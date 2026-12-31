import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { nextTick } from 'vue'
import { usePreferencesStore } from '../preferences'
import { BUILTIN_THEMES, DEFAULT_PREFERENCES } from '@/config/preferences'
import { HEADER_WIDGET_META } from '@/views/layout/header/catalog'
import { i18n, resolveLocale, SUPPORTED_LOCALES, DEFAULT_LOCALE } from '@/locales'

const STORAGE_KEY = 'amms-preferences'

describe('Preferences Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    document.documentElement.className = ''
    document.documentElement.removeAttribute('style')
    i18n.global.locale.value = DEFAULT_LOCALE
  })

  it('starts from the default preferences', () => {
    const store = usePreferencesStore()
    expect(store.prefs).toEqual(DEFAULT_PREFERENCES)
  })

  it('restores persisted preferences', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ layoutMode: 'horizontal', sidebarWidth: 240 })
    )
    const store = usePreferencesStore()
    expect(store.prefs.layoutMode).toBe('horizontal')
    expect(store.prefs.sidebarWidth).toBe(240)
  })

  it('ignores a corrupted persisted payload', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    const store = usePreferencesStore()
    expect(store.prefs).toEqual(DEFAULT_PREFERENCES)
  })

  it('persists changes to localStorage', async () => {
    const store = usePreferencesStore()
    store.prefs.sidebarWidth = 288
    await nextTick()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) as string).sidebarWidth).toBe(288)
  })

  it('applies the primary colour to the document element', async () => {
    const store = usePreferencesStore()
    store.prefs.builtinTheme = 'zinc'
    await nextTick()
    const primary = document.documentElement.style.getPropertyValue('--amms-primary')
    expect(primary).toBeTruthy()
    expect(primary.toLowerCase()).toBe('#434343')
  })
  it('applies the sidebar width to the document element', async () => {
    const store = usePreferencesStore()
    store.prefs.sidebarWidth = 260
    await nextTick()
    expect(document.documentElement.style.getPropertyValue('--amms-sidebar-width')).toBe('260px')
  })

  it('toggles the dark class on the document element', async () => {
    const store = usePreferencesStore()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    store.toggleTheme()
    await nextTick()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(store.isDark).toBe(true)
  })

  it('restores interaction transitions after applying theme tokens', async () => {
    const store = usePreferencesStore()
    store.toggleTheme()
    await nextTick()
    expect(document.documentElement.classList.contains('amms-no-transition')).toBe(false)
  })

  it('keeps the sidebar light unless the dark sidebar preference is on', async () => {
    const store = usePreferencesStore()
    store.prefs.darkSidebar = false
    await nextTick()
    expect(document.documentElement.classList.contains('amms-sidebar-dark')).toBe(false)
    store.prefs.darkSidebar = true
    await nextTick()
    expect(document.documentElement.classList.contains('amms-sidebar-dark')).toBe(true)
  })

  it('marks a light header when the dark header preference is off', async () => {
    usePreferencesStore()
    await nextTick()
    expect(document.documentElement.classList.contains('amms-light-header')).toBe(true)
  })

  it('removes the light header class when the dark header preference is on', async () => {
    const store = usePreferencesStore()
    await nextTick()
    store.prefs.darkHeader = true
    await nextTick()
    expect(document.documentElement.classList.contains('amms-light-header')).toBe(false)
    store.prefs.darkHeader = false
    await nextTick()
    expect(document.documentElement.classList.contains('amms-light-header')).toBe(true)
  })

  it('toggles the gray and colour-weak classes', async () => {
    const store = usePreferencesStore()
    store.prefs.grayMode = true
    store.prefs.colorWeak = true
    store.prefs.watermark = true
    await nextTick()
    const root = document.documentElement
    expect(root.classList.contains('amms-gray')).toBe(true)
    expect(root.classList.contains('amms-color-weak')).toBe(true)
    expect(root.classList.contains('amms-watermark')).toBe(true)
  })

  it('never applies a dedicated white-theme class', async () => {
    const store = usePreferencesStore()
    store.prefs.builtinTheme = 'default'
    await nextTick()
    expect(document.documentElement.classList.contains('amms-theme-white')).toBe(false)
    expect(document.documentElement.classList.contains('amms-light-sidebar')).toBe(false)
  })

  it('keeps the selected theme when dark mode is requested', async () => {
    const store = usePreferencesStore()
    store.prefs.builtinTheme = 'zinc'
    await nextTick()
    store.setThemeMode('dark')
    await nextTick()
    expect(store.prefs.builtinTheme).toBe('zinc')
    expect(store.prefs.themeMode).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('switches to dark mode from the header toggle without resetting the theme', async () => {
    const store = usePreferencesStore()
    store.prefs.builtinTheme = 'zinc'
    await nextTick()
    store.toggleTheme()
    await nextTick()
    expect(store.prefs.themeMode).toBe('dark')
    expect(store.prefs.builtinTheme).toBe('zinc')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('applies the custom primary colour when the custom theme is selected', async () => {
    const store = usePreferencesStore()
    store.prefs.builtinTheme = 'custom'
    store.prefs.customPrimary = '#ff6600'
    await nextTick()
    const primary = document.documentElement.style.getPropertyValue('--amms-primary')
    expect(primary.toLowerCase()).toBe('#ff6600')
  })

  it('falls back to the default primary when the custom colour is invalid', async () => {
    const store = usePreferencesStore()
    store.prefs.builtinTheme = 'custom'
    store.prefs.customPrimary = 'not-a-colour'
    await nextTick()
    const primary = document.documentElement.style.getPropertyValue('--amms-primary')
    expect(primary.toLowerCase()).toBe(BUILTIN_THEMES[0].primary.toLowerCase())
  })

  it('ties the sidebar active background to the theme colour', async () => {
    const store = usePreferencesStore()
    store.prefs.builtinTheme = 'zinc'
    await nextTick()
    const bg = document.documentElement.style.getPropertyValue('--amms-sidebar-active-bg')
    expect(bg.toLowerCase()).toBe('#434343')
  })

  it('resets every preference back to the defaults', async () => {
    const store = usePreferencesStore()
    store.prefs.layoutMode = 'horizontal'
    store.prefs.sidebarWidth = 300
    store.reset()
    await nextTick()
    expect(store.prefs.layoutMode).toBe(DEFAULT_PREFERENCES.layoutMode)
    expect(store.prefs.sidebarWidth).toBe(DEFAULT_PREFERENCES.sidebarWidth)
  })

  it('resets the language to the computer language', async () => {
    const spy = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['zh-CN', 'en-US'])
    try {
      const store = usePreferencesStore()
      store.setLocale('en-US')
      await nextTick()
      store.reset()
      await nextTick()
      expect(store.prefs.locale).toBe('zh-CN')
      expect(i18n.global.locale.value).toBe('zh-CN')
      expect(document.documentElement.lang).toBe('zh-CN')
    } finally {
      spy.mockRestore()
    }
  })

  it('uses the computer language when no locale has been stored yet', () => {
    const spy = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['zh-TW'])
    try {
      const store = usePreferencesStore()
      expect(store.prefs.locale).toBe('zh-TW')
      expect(i18n.global.locale.value).toBe('zh-TW')
    } finally {
      spy.mockRestore()
    }
  })

  it('keeps a stored language instead of the computer language', () => {
    const spy = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['zh-CN'])
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ locale: 'en-US' }))
      const store = usePreferencesStore()
      expect(store.prefs.locale).toBe('en-US')
    } finally {
      spy.mockRestore()
    }
  })

  it('reports the placement of each widget', () => {
    const store = usePreferencesStore()
    expect(store.widgetPlacement('search')).toBe('top')
    expect(store.widgetPlacement('preferences')).toBe('top')
    expect(store.widgetPlacement('timezone')).toBe('sidebar')
    store.prefs.widgets.search = 'tabBar'
    expect(store.widgetPlacement('search')).toBe('tabBar')
    store.prefs.widgets.timezone = 'top'
    expect(store.widgetPlacement('timezone')).toBe('top')
  })

  it('returns undefined for unknown widgets', () => {
    const store = usePreferencesStore()
    expect(store.widgetPlacement('does-not-exist')).toBeUndefined()
  })

  it('keeps widgets in place when switching to horizontal by default', async () => {
    const store = usePreferencesStore()
    expect(store.prefs.widgetsToTabBar).toBe(false)
    store.setLayoutMode('horizontal')
    await nextTick()
    expect(store.prefs.layoutMode).toBe('horizontal')
    expect(store.prefs.widgets.search).toBe('top')
    expect(store.prefs.widgets.timezone).toBe('sidebar')
    // Sidebar widgets fall back to the header in horizontal mode
    expect(store.widgetPlacement('timezone')).toBe('top')
    expect(store.widgetPlacement('role')).toBe('top')
    store.setLayoutMode('vertical')
    await nextTick()
    expect(store.prefs.layoutMode).toBe('vertical')
    expect(store.widgetPlacement('timezone')).toBe('sidebar')
  })

  it('moves all widgets to the tab bar in vertical layout and restores their placements', async () => {
    const store = usePreferencesStore()
    store.setWidgetsToTabBar(true)
    await nextTick()
    expect(store.prefs.widgetsToTabBar).toBe(true)
    for (const widget of HEADER_WIDGET_META) {
      expect(store.widgetPlacement(widget.key)).toBe('tabBar')
      expect(store.prefs.widgets[widget.key]).toBe('tabBar')
    }
    store.setWidgetsToTabBar(false)
    await nextTick()
    expect(store.prefs.widgetsToTabBar).toBe(false)
    expect(store.widgetPlacement('timezone')).toBe('sidebar')
    expect(store.widgetPlacement('role')).toBe('sidebar')
    expect(store.widgetPlacement('search')).toBe('top')
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) as string).widgets.timezone).toBe('sidebar')
  })

  it('moves all widgets to the tab bar in horizontal layout too', async () => {
    const store = usePreferencesStore()
    store.setLayoutMode('horizontal')
    store.setWidgetsToTabBar(true)
    await nextTick()
    for (const widget of HEADER_WIDGET_META) {
      expect(store.widgetPlacement(widget.key)).toBe('tabBar')
    }
    store.setLayoutMode('vertical')
    await nextTick()
    for (const widget of HEADER_WIDGET_META) {
      expect(store.widgetPlacement(widget.key)).toBe('tabBar')
    }
    store.setWidgetsToTabBar(false)
    await nextTick()
    expect(store.widgetPlacement('timezone')).toBe('sidebar')
  })

  it('persists the login layout and accent colour', async () => {
    const store = usePreferencesStore()
    store.setLoginLayout('center')
    store.setLoginPrimary('#10b981')
    await nextTick()
    expect(store.prefs.loginLayout).toBe('center')
    expect(store.prefs.loginPrimary).toBe('#10b981')
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) as string)
    expect(saved.loginLayout).toBe('center')
    expect(saved.loginPrimary).toBe('#10b981')
    store.setLoginLayout('nope')
    store.setLoginPrimary('bad')
    expect(store.prefs.loginLayout).toBe('right')
    expect(store.prefs.loginPrimary).toBe('#7c3aed')
  })

  it('switches the interface language', () => {
    const store = usePreferencesStore()
    store.setLocale('zh-CN')
    expect(store.prefs.locale).toBe('zh-CN')
    expect(i18n.global.locale.value).toBe('zh-CN')
    expect(document.documentElement.lang).toBe('zh-CN')
  })

  it('falls back to the default language for an unsupported value', () => {
    const store = usePreferencesStore()
    store.setLocale('fr-FR')
    expect(store.prefs.locale).toBe(DEFAULT_LOCALE)
    expect(i18n.global.locale.value).toBe(DEFAULT_LOCALE)
    expect(document.documentElement.lang).toBe(DEFAULT_LOCALE)
  })

})

describe('locale helpers', () => {
  it('accepts the supported locales', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(resolveLocale(locale.value)).toBe(locale.value)
    }
  })

  it('falls back for an unsupported locale', () => {
    expect(resolveLocale('fr-FR')).toBe(DEFAULT_LOCALE)
    expect(resolveLocale(null)).toBe(DEFAULT_LOCALE)
  })
})
