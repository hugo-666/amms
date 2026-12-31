// Pure logic layer for preferences: types, defaults, persistence parsing and helpers.
// No Vue / Pinia / DOM dependency here, so it stays easy to unit test.

import { defaultModuleStates } from '@/modules'
import { resolveLocale } from '@/locales/config'
import { HEADER_WIDGET_META } from '@/views/layout/header/catalog'

/** Stored preferences schema version; bumped whenever legacy values need migrating */
export const PREFERENCES_SCHEMA_VERSION = 4

export type LayoutMode = 'vertical' | 'horizontal'
export type LoginLayout = 'left' | 'center' | 'right'
export type ThemeMode = 'light' | 'dark' | 'auto'
export type NavStyle = 'round' | 'plain'
export type BreadcrumbStyle = 'default' | 'background'
export type TabStyle = 'google' | 'plain' | 'card' | 'light'
/**
 * Widget placement: top = header action, tabBar = action at the end of the tab bar,
 * sidebar = below the sidebar menu, userMenu = entry inside the avatar menu.
 * The module switch controls visibility.
 */
export type WidgetPlacement = 'top' | 'tabBar' | 'sidebar' | 'userMenu'

export interface Preferences {
  /** Persisted schema version used to migrate legacy payloads */
  schemaVersion: number
  // Layout
  layoutMode: LayoutMode
  /** Login form alignment: left, centered card, or right */
  loginLayout: LoginLayout
  /** Accent colour of the login page */
  loginPrimary: string
  sidebarDrag: boolean
  /** Internal collapsed state driven by the three-step sidebar toggle */
  collapseMenu: boolean
  sidebarWidth: number
  showHeader: boolean
  // Navigation menu
  navStyle: NavStyle
  navAccordion: boolean
  // Breadcrumb
  showBreadcrumb: boolean
  breadcrumbHideSingle: boolean
  breadcrumbIcon: boolean
  breadcrumbStyle: BreadcrumbStyle
  // Tab bar
  showTabs: boolean
  persistTabs: boolean
  tabHistory: boolean
  maxTabs: number
  tabDragSort: boolean
  tabScroll: boolean
  tabMiddleClose: boolean
  tabIcon: boolean
  tabMore: boolean
  tabMaximize: boolean
  tabStyle: TabStyle
  // Widgets and loadable modules
  widgets: Record<string, WidgetPlacement>
  /** Move all functional widgets to the tab bar in any layout mode */
  widgetsToTabBar: boolean
  /** Placement snapshot taken before widgets move to the tab bar, restored when turned off */
  widgetsBackup: Record<string, WidgetPlacement>
  /** Display order of header widgets across all placement slots */
  widgetOrder: string[]
  /** Enabled state of feature modules, controlled by the Extensions tab and persisted with preferences */
  modules: Record<string, boolean>
  /** Enabled state and order of workbench cards */
  cardModules: Record<string, boolean>
  cardOrder: string[]
  // Appearance
  themeMode: ThemeMode
  darkSidebar: boolean
  darkHeader: boolean
  builtinTheme: string
  /** Accent colour of the custom theme (active when builtinTheme is custom) */
  customPrimary: string
  radius: string
  fontSize: number
  colorWeak: boolean
  grayMode: boolean
  // General
  locale: string
  timezone: string
  watermark: boolean
  // Animation
  progressBar: boolean
  pageLoading: boolean
}

export const DEFAULT_LOGIN_PRIMARY = '#7c3aed'
export const LOGIN_LAYOUTS: LoginLayout[] = ['left', 'center', 'right']

export const DEFAULT_PREFERENCES: Preferences = {
  schemaVersion: PREFERENCES_SCHEMA_VERSION,
  layoutMode: 'vertical',
  loginLayout: 'right',
  loginPrimary: DEFAULT_LOGIN_PRIMARY,
  sidebarDrag: true,
  collapseMenu: false,
  sidebarWidth: 210,
  showHeader: true,
  navStyle: 'round',
  navAccordion: true,
  showBreadcrumb: true,
  breadcrumbHideSingle: false,
  breadcrumbIcon: false,
  breadcrumbStyle: 'default',
  showTabs: true,
  persistTabs: false,
  tabHistory: true,
  maxTabs: 0,
  tabDragSort: true,
  tabScroll: true,
  tabMiddleClose: false,
  tabIcon: true,
  tabMore: true,
  tabMaximize: true,
  tabStyle: 'google',
  widgets: {
    search: 'top',
    preferences: 'top',
    theme: 'top',
    locale: 'top',
    timezone: 'sidebar',
    role: 'sidebar',
    notice: 'top',
    logout: 'top',
  },
  widgetsToTabBar: false,
  widgetsBackup: {},
  widgetOrder: HEADER_WIDGET_META.map((widget) => widget.key),
  modules: defaultModuleStates(),
  cardModules: {
    todo: true,
    flow: true,
    warning: true,
    notice: true,
    memo: false,
    links: false,
    apps: false,
  },
  cardOrder: ['todo', 'flow', 'notice', 'warning', 'memo', 'links', 'apps'],
  themeMode: 'light',
  darkSidebar: false,
  darkHeader: false,
  builtinTheme: 'default',
  customPrimary: '#0960bd',
  radius: '0.5',
  fontSize: 14,
  colorWeak: false,
  grayMode: false,
  locale: 'en-US',
  timezone: 'UTC',
  watermark: false,
  progressBar: true,
  pageLoading: true,
}

export const SIDEBAR_WIDTH_MIN = 160
export const SIDEBAR_WIDTH_MAX = 320

/** Font size base: --amms-font-scale = fontSize / FONT_SIZE_BASE */
export const FONT_SIZE_BASE = 14
export const FONT_SIZE_MIN = 10
export const FONT_SIZE_MAX = 20

/** Radius presets (rem semantics) mapped to px */
export const RADIUS_PX: Record<string, number> = {
  '0': 0,
  '0.25': 4,
  '0.5': 8,
  '0.75': 12,
  '1': 16,
}

/** Layout modes that render a horizontal menu in the header */
export const HORIZONTAL_MENU_MODES: LayoutMode[] = ['horizontal']

/** Layout modes that do not render a sidebar */
export const NO_SIDEBAR_MODES: LayoutMode[] = ['horizontal']

export const TAB_STYLES: TabStyle[] = ['google', 'plain', 'card', 'light']

/** Placements available to regular widgets: header or tab bar */
export const WIDGET_PLACEMENTS: WidgetPlacement[] = ['top', 'tabBar']
/** Timezone additionally supports sitting below the sidebar menu */
export const TIMEZONE_PLACEMENTS: WidgetPlacement[] = ['top', 'tabBar', 'sidebar']
/** Personal settings additionally supports the avatar menu */
export const PREFERENCES_PLACEMENTS: WidgetPlacement[] = ['top', 'tabBar', 'userMenu']
/** Role switcher supports both below the menu and inside the avatar menu */
export const ROLE_PLACEMENTS: WidgetPlacement[] = ['top', 'tabBar', 'sidebar', 'userMenu']
/** Sign out additionally supports sitting inside the avatar menu */
export const LOGOUT_PLACEMENTS: WidgetPlacement[] = ['top', 'tabBar', 'userMenu']

/** Allowed placements of a widget key */
export function widgetPlacements(key: string): WidgetPlacement[] {
  if (key === 'timezone') return TIMEZONE_PLACEMENTS
  if (key === 'preferences') return PREFERENCES_PLACEMENTS
  if (key === 'role') return ROLE_PLACEMENTS
  if (key === 'logout') return LOGOUT_PLACEMENTS
  return WIDGET_PLACEMENTS
}

/** Move every registered widget to the given placement */
export function applyWidgetsPlacement(prefs: Preferences, placement: WidgetPlacement): void {
  for (const widget of HEADER_WIDGET_META) {
    if (widgetPlacements(widget.key).includes(placement)) {
      prefs.widgets[widget.key] = placement
    }
  }
}

/** Effective placement of a widget, honouring the tab-bar override and horizontal fallback */
export function resolveWidgetPlacement(
  prefs: Pick<Preferences, 'layoutMode' | 'widgetsToTabBar' | 'widgets'>,
  key: string
): WidgetPlacement | undefined {
  const placement = prefs.widgets[key]
  if (!placement) return undefined
  if (prefs.widgetsToTabBar) return 'tabBar'
  // Horizontal layout has no sidebar; these widgets fall back to the header
  if (prefs.layoutMode === 'horizontal' && placement === 'sidebar') return 'top'
  return placement
}

/** Restore the placement snapshot taken before widgets moved to the tab bar */
export function restoreWidgetPlacements(prefs: Preferences): void {
  const restored = { ...DEFAULT_PREFERENCES.widgets, ...prefs.widgetsBackup }
  for (const key of Object.keys(restored)) {
    const placement = restored[key]
    prefs.widgets[key] = widgetPlacements(key).includes(placement)
      ? placement
      : DEFAULT_PREFERENCES.widgets[key]
  }
  prefs.widgetsBackup = {}
}

/** Keep known widget keys once, in the given order, and append any missing defaults */
export function normalizeWidgetOrder(order: unknown): string[] {
  const known = HEADER_WIDGET_META.map((widget) => widget.key)
  if (!Array.isArray(order)) return [...known]
  const seen = new Set<string>()
  const result: string[] = []
  for (const key of order) {
    if (typeof key === 'string' && known.includes(key) && !seen.has(key)) {
      seen.add(key)
      result.push(key)
    }
  }
  for (const key of known) {
    if (!seen.has(key)) result.push(key)
  }
  return result
}

/** Move a widget key from its current index to the target widget's index */
export function reorderWidgetOrder(order: string[], from: string, to: string): string[] {
  if (from === to) return [...order]
  const fromIndex = order.indexOf(from)
  const toIndex = order.indexOf(to)
  if (fromIndex < 0 || toIndex < 0) return [...order]
  const next = [...order]
  next.splice(fromIndex, 1)
  next.splice(toIndex, 0, from)
  return next
}

/** Sort keyed items (widgets, preferences rows) by the stored widget order */
export function sortByWidgetOrder<T extends { key: string }>(items: T[], order: string[]): T[] {
  const positions = new Map(order.map((key, index) => [key, index]))
  return [...items].sort(
    (a, b) => (positions.get(a.key) ?? Infinity) - (positions.get(b.key) ?? Infinity)
  )
}

/** Whether a layout mode renders the horizontal menu */
export function showHorizontalMenu(mode: LayoutMode): boolean {
  return HORIZONTAL_MENU_MODES.includes(mode)
}

/** Whether a layout mode renders the sidebar area */
export function showSidebarForMode(mode: LayoutMode): boolean {
  return !NO_SIDEBAR_MODES.includes(mode)
}

/** Whether a layout mode supports breadcrumb navigation */
export function showBreadcrumbForMode(mode: LayoutMode): boolean {
  return !NO_SIDEBAR_MODES.includes(mode)
}

/** Three-step sidebar display: expanded -> collapsed -> hidden -> expanded */
export type SidebarDisplay = 'expanded' | 'collapsed' | 'hidden'

export function resolveSidebarDisplay(hidden: boolean, collapseMenu: boolean): SidebarDisplay {
  if (hidden) return 'hidden'
  return collapseMenu ? 'collapsed' : 'expanded'
}

export function nextSidebarDisplay(current: SidebarDisplay): SidebarDisplay {
  if (current === 'expanded') return 'collapsed'
  if (current === 'collapsed') return 'hidden'
  return 'expanded'
}

/** Font scale factor for calc(Npx * var(--amms-font-scale)) */
export function resolveFontScale(fontSize: number): number {
  const safe = Number.isFinite(fontSize) ? fontSize : FONT_SIZE_BASE
  return Number((safe / FONT_SIZE_BASE).toFixed(4))
}

/**
 * Fresh deep copy of the default preferences (nested maps and arrays stay mutable).
 * `locale` overrides the default language (e.g. the computer language on reset).
 */
export function createDefaultPreferences(locale?: string): Preferences {
  return {
    ...DEFAULT_PREFERENCES,
    locale: locale ? resolveLocale(locale) : DEFAULT_PREFERENCES.locale,
    widgets: { ...DEFAULT_PREFERENCES.widgets },
    widgetsBackup: { ...DEFAULT_PREFERENCES.widgetsBackup },
    modules: { ...DEFAULT_PREFERENCES.modules },
    cardModules: { ...DEFAULT_PREFERENCES.cardModules },
    cardOrder: [...DEFAULT_PREFERENCES.cardOrder],
  }
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Validate and merge field by field; corrupted local data is discarded in favour of defaults.
 * `defaultLocale` seeds the language when the stored payload has none (e.g. computer language).
 */
export function parseSavedPreferences(raw: string | null, defaultLocale?: string): Preferences {
  const base = createDefaultPreferences(defaultLocale)
  if (!raw) return base
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return base
  }
  if (!isPlainObject(parsed)) return base

  const result = { ...base } as Preferences
  // The old horizontal-only toggle was renamed and is now layout-independent
  if (!('widgetsToTabBar' in parsed) && parsed.horizontalWidgetsToTabBar === true) {
    result.widgetsToTabBar = true
  }
  const target = result as unknown as Record<string, unknown>
  for (const key of Object.keys(base) as (keyof Preferences)[]) {
    if (!(key in parsed)) continue
    const value = parsed[key as string]
    const fallback = base[key]
    if (Array.isArray(fallback)) {
      if (Array.isArray(value) && value.every((v) => typeof v === 'string')) {
        target[key] = [...value]
      }
      continue
    }
    if (isPlainObject(fallback)) {
      if (isPlainObject(value)) {
        target[key] = { ...fallback, ...value }
      }
      continue
    }
    if (typeof fallback === 'number') {
      if (typeof value === 'number' && Number.isFinite(value)) {
        target[key] = value
      }
      continue
    }
    if (typeof fallback === 'boolean') {
      if (typeof value === 'boolean') {
        target[key] = value
      }
      continue
    }
    if (typeof fallback === 'string' && typeof value === 'string') {
      target[key] = value
    }
  }
  result.layoutMode = result.layoutMode === 'horizontal' ? 'horizontal' : 'vertical'
  result.locale = resolveLocale(result.locale)
  result.loginLayout = LOGIN_LAYOUTS.includes(result.loginLayout as LoginLayout)
    ? result.loginLayout
    : DEFAULT_PREFERENCES.loginLayout
  result.loginPrimary = resolveCustomPrimary(result.loginPrimary, DEFAULT_LOGIN_PRIMARY)
  // Legacy "simple" tab style maps to the plain style
  const rawTabStyle = (result.tabStyle as string) === 'simple' ? 'plain' : result.tabStyle
  result.tabStyle = TAB_STYLES.includes(rawTabStyle) ? rawTabStyle : 'google'
  result.sidebarWidth = clampSidebarWidth(result.sidebarWidth)
  result.maxTabs = Math.max(0, Math.min(30, Math.round(result.maxTabs)))
  result.fontSize = Math.max(FONT_SIZE_MIN, Math.min(FONT_SIZE_MAX, Math.round(result.fontSize)))
  result.builtinTheme = builtinThemePreset(result.builtinTheme).key
  result.widgetOrder = normalizeWidgetOrder(result.widgetOrder)
  // Widget placement migration: visibility used to be a placement ("hidden"/"auto"); now the
  // module switch controls visibility and the placement only picks the slot (header / tab bar /
  // below menu). Legacy payloads without a schemaVersion still carry the old tokens.
  const version = typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 0
  const legacyWidgetTokens = version < 2
  const widgetModules: Record<string, string> = Object.fromEntries(
    HEADER_WIDGET_META.map((widget) => [widget.key, widget.module])
  )
  for (const key of Object.keys(base.widgets)) {
    let placement = result.widgets[key]
    if (legacyWidgetTokens) {
      if (placement === 'auto') {
        placement = 'top'
      } else if (placement === 'hidden') {
        // Keep the widget hidden by switching its module off
        const moduleKey = widgetModules[key]
        if (moduleKey) result.modules[moduleKey] = false
        placement = key === 'timezone' ? 'sidebar' : key === 'preferences' ? 'tabBar' : 'top'
      }
    }
    result.widgets[key] = widgetPlacements(key).includes(placement) ? placement : base.widgets[key]
  }
  if (version < 3) {
    // Undo the automatic "every widget to tab bar" migration from earlier horizontal layouts
    for (const key of Object.keys(base.widgets)) {
      if (result.widgets[key] === 'tabBar' && base.widgets[key] !== 'tabBar') {
        result.widgets[key] = base.widgets[key]
      }
    }
  }
  if (version < 4) {
    // Personal settings used to default to the tab bar; move the old default to the header
    if (result.widgets.preferences === 'tabBar') {
      result.widgets.preferences = 'top'
    }
  }
  // Drop retired entries carried by older stored payloads
  delete result.widgets.lock
  delete result.modules.headerLock
  delete result.modules.tabEnhance
  result.schemaVersion = PREFERENCES_SCHEMA_VERSION
  return result
}

export function clampSidebarWidth(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PREFERENCES.sidebarWidth
  return Math.max(SIDEBAR_WIDTH_MIN, Math.min(SIDEBAR_WIDTH_MAX, Math.round(value)))
}

function parseHex(hex: string): { r: number; g: number; b: number } | null {
  const normalized = hex.trim().replace('#', '')
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((c) => c + c)
          .join('')
      : normalized
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  }
}

const toHex = (value: number) =>
  Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')

/** Blend a colour towards a target; ratio is 0..1 */
export function mixHex(color: string, target: string, ratio: number): string {
  const from = parseHex(color)
  const to = parseHex(target)
  if (!from || !to) return color
  const r = from.r + (to.r - from.r) * ratio
  const g = from.g + (to.g - from.g) * ratio
  const b = from.b + (to.b - from.b) * ratio
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

/** Negative amount darkens, positive amount lightens */
export function shadeHex(color: string, amount: number): string {
  const target = amount < 0 ? '#000000' : '#ffffff'
  return mixHex(color, target, Math.abs(amount))
}

/** Relative luminance (0..1), used to check contrast between the primary colour and white text */
export function relativeLuminance(color: string): number {
  const rgb = parseHex(color)
  if (!rgb) return 0
  const channel = (value: number) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
}

/** One entry of the built-in theme swatch catalogue */
export interface ThemeSwatch {
  /** Theme identifier */
  key: string
  /** Display name */
  label: string
  /** Swatch preview colour */
  color: string
  /** Effective accent colour */
  primary: string
  /** Custom colour entry (shows a palette icon instead of a swatch) */
  custom?: boolean
}

/**
 * Built-in theme catalogue: swatch and effective accent colour share one source,
 * avoiding two independently maintained colour tables.
 *
 * Note: light appearance is a site-wide white skin (content, sidebar and header are white-based),
 * built-in themes only switch the accent colour; dark appearance is handled by html.dark.
 */
export const BUILTIN_THEMES: ThemeSwatch[] = [
  { key: 'default', label: 'Default', color: '#0960bd', primary: '#0960bd' },
  { key: 'zinc', label: 'Zinc Gray', color: '#434343', primary: '#434343' },
  { key: 'custom', label: 'Custom', color: '', primary: '', custom: true },
]

/** Unknown keys fall back to the default theme */
export function builtinThemePreset(key: string): ThemeSwatch {
  return BUILTIN_THEMES.find((theme) => theme.key === key) ?? BUILTIN_THEMES[0]
}

/** Accent colour of the custom theme; invalid values fall back to the default primary */
export function resolveCustomPrimary(
  value: string,
  fallback = BUILTIN_THEMES[0].primary
): string {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim())
    ? value.trim()
    : fallback
}

/**
 * Effective accent colour of the current theme.
 * The custom theme uses the picked colour; other themes come from the catalogue.
 */
export function resolveThemePrimary(builtinTheme: string, customPrimary: string): string {
  const preset = builtinThemePreset(builtinTheme)
  if (preset.custom) return resolveCustomPrimary(customPrimary)
  return preset.primary
}

export interface ThemeColors {
  primary: string
  hover: string
}

/** Dark mode needs a lighter primary, otherwise contrast on dark backgrounds is too low */
export function resolveThemeColors(primary: string, isDark: boolean): ThemeColors {
  if (!parseHex(primary)) return { primary: '#0960bd', hover: '#0e6fd9' }
  if (isDark) {
    return {
      primary: mixHex(primary, '#ffffff', 0.35),
      hover: mixHex(primary, '#ffffff', 0.5),
    }
  }
  return { primary, hover: shadeHex(primary, -0.12) }
}

/** Neutral highlight fill used by the dark theme (matches the charcoal reference palette) */
export const DARK_ACTIVE_BG = '#2e3033'

/**
 * Active sidebar item background.
 * Light mode follows the theme colour; a very light primary (e.g. lemon) is darkened
 * so white text stays readable. Dark mode uses a neutral #2e3033 fill (matching the
 * reference dark theme) instead of a coloured block, keeping white text readable.
 */
export function resolveSidebarActiveBg(primary: string, isDark: boolean): string {
  if (isDark) return DARK_ACTIVE_BG
  if (!parseHex(primary)) return BUILTIN_THEMES[0].primary
  return relativeLuminance(primary) > 0.45 ? shadeHex(primary, -0.45) : primary
}

export interface ChromeState {
  isDark: boolean
  darkSidebar: boolean
  darkHeader: boolean
}

/** Derive the effective light/dark state from the theme mode and system preference */
export function resolveChrome(
  prefs: Pick<
    Preferences,
    'themeMode' | 'darkSidebar' | 'darkHeader'
  >,
  systemPrefersDark: boolean
): ChromeState {
  const isDark =
    prefs.themeMode === 'dark' || (prefs.themeMode === 'auto' && systemPrefersDark)
  return {
    isDark,
    // Dark mode always uses a dark sidebar and dark header
    darkSidebar: isDark || prefs.darkSidebar,
    darkHeader: isDark || prefs.darkHeader,
  }
}

