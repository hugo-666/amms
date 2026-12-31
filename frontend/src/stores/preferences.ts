import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { applyLocale } from '@/locales'
import { detectSystemLocale } from '@/locales/config'
import {
  SETTING_KEYS,
  userSettings,
} from '@/services/settings'
import {
  DEFAULT_LOGIN_PRIMARY,
  DEFAULT_PREFERENCES,
  LOGIN_LAYOUTS,
  createDefaultPreferences,
  RADIUS_PX,
  applyWidgetsPlacement,
  parseSavedPreferences,
  resolveChrome,
  resolveFontScale,
  resolveSidebarActiveBg,
  resolveThemeColors,
  resolveThemePrimary,
  resolveWidgetPlacement,
  resolveCustomPrimary,
  restoreWidgetPlacements,
  type LayoutMode,
  type LoginLayout,
  type Preferences,
  type WidgetPlacement,
} from '@/config/preferences'

const STORAGE_KEY = SETTING_KEYS.preferences
const LEGACY_THEME_KEY = SETTING_KEYS.theme

const readSystemPrefersDark = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * Preferences store: keeps every UI preference, persists it via user settings,
 * and applies appearance values to <html> (dark mode, primary, radius, font scale, grayscale...).
 */
export const usePreferencesStore = defineStore('preferences', () => {
  const prefs = ref<Preferences>(loadInitial())
  const systemPrefersDark = ref(readSystemPrefersDark())

  const chrome = computed(() => resolveChrome(prefs.value, systemPrefersDark.value))
  const isDark = computed(() => chrome.value.isDark)

  function loadInitial(): Preferences {
    const raw = userSettings.get(STORAGE_KEY)
    // Language falls back to the computer language when nothing (or no locale) is stored
    const parsed = parseSavedPreferences(raw, detectSystemLocale())
    // Keep compatibility with the legacy separately stored light/dark preference
    if (!raw && userSettings.get(LEGACY_THEME_KEY) === 'dark') {
      parsed.themeMode = 'dark'
    }
    // Migrate the legacy standalone workbench card order into personal settings once
    const legacyCards = userSettings.get(SETTING_KEYS.workbenchWidgets)
    if (legacyCards) {
      try {
        const keys: unknown = JSON.parse(legacyCards)
        if (Array.isArray(keys) && keys.every((k) => typeof k === 'string')) {
          parsed.cardOrder = [...keys, ...parsed.cardOrder.filter((k) => !keys.includes(k))]
          parsed.cardModules = Object.fromEntries(
            Object.keys(parsed.cardModules).map((k) => [k, keys.includes(k)])
          )
        }
      } catch {
        // Ignore corrupted legacy data
      }
      userSettings.remove(SETTING_KEYS.workbenchWidgets)
    }
    return parsed
  }

  function save() {
    userSettings.set(STORAGE_KEY, JSON.stringify(prefs.value))
  }

  /** Reload preferences after switching the logged-in user scope */
  function reload() {
    prefs.value = loadInitial()
    applyToDocument()
  }

  /** Sync appearance preferences to the root element for global styles */
  function applyToDocument() {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const state = chrome.value
    const primary = resolveThemePrimary(prefs.value.builtinTheme, prefs.value.customPrimary)
    const colors = resolveThemeColors(primary, state.isDark)
    const radius = RADIUS_PX[prefs.value.radius] ?? 8

    root.classList.add('amms-no-transition')
    root.classList.toggle('dark', state.isDark)
    // Light mode is white site-wide; only the dark-sidebar switch restores the classic navy sidebar
    root.classList.toggle('amms-sidebar-dark', state.darkSidebar)
    root.classList.toggle('amms-light-header', !state.darkHeader)
    root.classList.toggle('amms-gray', prefs.value.grayMode)
    root.classList.toggle('amms-color-weak', prefs.value.colorWeak)
    root.classList.toggle('amms-watermark', prefs.value.watermark)

    root.style.setProperty('--amms-primary', colors.primary)
    root.style.setProperty('--amms-primary-hover', colors.hover)
    root.style.setProperty('--login-primary', prefs.value.loginPrimary)
    root.style.setProperty('--amms-sidebar-active-bg', resolveSidebarActiveBg(primary, state.isDark))
    root.style.setProperty('--amms-font-size', `${prefs.value.fontSize}px`)
    root.style.setProperty('--amms-font-scale', `${resolveFontScale(prefs.value.fontSize)}`)
    root.style.setProperty('--amms-radius', `${radius}px`)
    root.style.setProperty('--amms-sidebar-width', `${prefs.value.sidebarWidth}px`)
    root.style.setProperty('--el-border-radius-base', `${radius}px`)
    root.style.setProperty('--el-border-radius-small', `${Math.max(0, radius - 4)}px`)
    // Flush the new tokens with transitions disabled, then restore them so
    // hover / interaction transitions keep working on subsequent updates.
    void root.offsetWidth
    root.classList.remove('amms-no-transition')
  }

  function reset() {
    // Reset restores every preference, with the language following the computer language
    prefs.value = createDefaultPreferences(detectSystemLocale())
    save()
    applyToDocument()
  }

  function setThemeMode(mode: Preferences['themeMode']) {
    prefs.value.themeMode = mode
  }

  /** Header theme button: toggle between light and dark */
  function toggleTheme() {
    prefs.value.themeMode = chrome.value.isDark ? 'light' : 'dark'
  }

  /** Switch UI language: persist the preference and sync vue-i18n + Element Plus + <html lang> */
  function setLocale(locale: string) {
    prefs.value.locale = applyLocale(locale)
  }

  /** Placement of a widget (header, tab bar or below the menu); undefined for unknown keys */
  function widgetPlacement(key: string): WidgetPlacement | undefined {
    return resolveWidgetPlacement(prefs.value, key)
  }

  /** Select a layout mode without rewriting the user's widget placements */
  function setLayoutMode(mode: LayoutMode) {
    prefs.value.layoutMode = mode
  }

  /** Select the login form alignment and persist it */
  function setLoginLayout(layout: LoginLayout) {
    prefs.value.loginLayout = LOGIN_LAYOUTS.includes(layout)
      ? layout
      : DEFAULT_PREFERENCES.loginLayout
  }

  /** Select the login page accent colour and persist it */
  function setLoginPrimary(color: string) {
    prefs.value.loginPrimary = resolveCustomPrimary(color, DEFAULT_LOGIN_PRIMARY)
  }

  /** Move every functional widget to the tab bar in any layout, or restore their placements */
  function setWidgetsToTabBar(enabled: boolean) {
    if (prefs.value.widgetsToTabBar === enabled) return
    prefs.value.widgetsToTabBar = enabled
    if (enabled) {
      prefs.value.widgetsBackup = { ...prefs.value.widgets }
      applyWidgetsPlacement(prefs.value, 'tabBar')
    } else {
      restoreWidgetPlacements(prefs.value)
    }
  }

  watch(prefs, () => {
    save()
    applyToDocument()
  }, { deep: true })

  watch(chrome, () => {
    applyToDocument()
  })

  // Keep vue-i18n, Element Plus literals and <html lang> in sync on load, switch and account reload
  watch(
    () => prefs.value.locale,
    (value) => {
      applyLocale(value)
    },
    { immediate: true }
  )

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event: MediaQueryListEvent) => {
      systemPrefersDark.value = event.matches
    }
    if (typeof query.addEventListener === 'function') query.addEventListener('change', onChange)
    else if (typeof query.addListener === 'function') query.addListener(onChange)
  }

  applyToDocument()

  return {
    prefs,
    chrome,
    isDark,
    systemPrefersDark,
    save,
    applyToDocument,
    reset,
    reload,
    setThemeMode,
    setLocale,
    toggleTheme,
    widgetPlacement,
    setLayoutMode,
    setLoginLayout,
    setLoginPrimary,
    setWidgetsToTabBar,
  }
})
