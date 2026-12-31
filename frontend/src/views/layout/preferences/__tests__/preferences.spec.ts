import { describe, it, expect } from 'vitest'
import {
  BUILTIN_THEMES,
  DEFAULT_PREFERENCES,
  FONT_SIZE_BASE,
  HORIZONTAL_MENU_MODES,
  PREFERENCES_SCHEMA_VERSION,
  RADIUS_PX,
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  applyWidgetsPlacement,
  builtinThemePreset,
  clampSidebarWidth,
  createDefaultPreferences,
  mixHex,
  nextSidebarDisplay,
  normalizeWidgetOrder,
  parseSavedPreferences,
  reorderWidgetOrder,
  relativeLuminance,
  resolveChrome,
  resolveSidebarDisplay,
  resolveCustomPrimary,
  resolveFontScale,
  resolveSidebarActiveBg,
  resolveThemeColors,
  resolveThemePrimary,
  resolveWidgetPlacement,
  restoreWidgetPlacements,
  shadeHex,
  showBreadcrumbForMode,
  showHorizontalMenu,
  showSidebarForMode,
  sortByWidgetOrder,
  type LayoutMode,
} from '@/config/preferences'
import { HEADER_WIDGET_META } from '@/views/layout/header/catalog'

describe('parseSavedPreferences', () => {
  it('returns defaults when nothing is stored', () => {
    const prefs = parseSavedPreferences(null)
    expect(prefs).toEqual(DEFAULT_PREFERENCES)
  })

  it('falls back to defaults for corrupted JSON', () => {
    expect(parseSavedPreferences('{not json')).toEqual(DEFAULT_PREFERENCES)
  })

  it('falls back to defaults when the payload is not an object', () => {
    expect(parseSavedPreferences('"a string"')).toEqual(DEFAULT_PREFERENCES)
    expect(parseSavedPreferences('[1,2,3]')).toEqual(DEFAULT_PREFERENCES)
  })

  it('keeps valid stored values', () => {
    const prefs = parseSavedPreferences(
      JSON.stringify({ layoutMode: 'horizontal', sidebarWidth: 260, fontSize: 16 })
    )
    expect(prefs.layoutMode).toBe('horizontal')
    expect(prefs.sidebarWidth).toBe(260)
    expect(prefs.fontSize).toBe(16)
  })

  it('ignores values whose type does not match the default', () => {
    const prefs = parseSavedPreferences(
      JSON.stringify({ layoutMode: 123, showTabs: 'yes', sidebarWidth: 'wide' })
    )
    expect(prefs.layoutMode).toBe(DEFAULT_PREFERENCES.layoutMode)
    expect(prefs.showTabs).toBe(DEFAULT_PREFERENCES.showTabs)
    expect(prefs.sidebarWidth).toBe(DEFAULT_PREFERENCES.sidebarWidth)
  })

  it('merges nested widget preferences instead of replacing them', () => {
    const prefs = parseSavedPreferences(
      JSON.stringify({ schemaVersion: PREFERENCES_SCHEMA_VERSION, widgets: { theme: 'tabBar' } })
    )
    expect(prefs.widgets.theme).toBe('tabBar')
    expect(prefs.widgets.search).toBe(DEFAULT_PREFERENCES.widgets.search)
  })

  it('lets every widget pick header or tab bar and offers the below-menu slot to the timezone only', () => {
    const prefs = parseSavedPreferences(
      JSON.stringify({
        schemaVersion: PREFERENCES_SCHEMA_VERSION,
        widgets: { timezone: 'sidebar', theme: 'sidebar' },
      })
    )
    expect(prefs.widgets.timezone).toBe('sidebar')
    expect(prefs.widgets.theme).toBe(DEFAULT_PREFERENCES.widgets.theme)
  })

  it('migrates legacy placements: auto to header, hidden to module off, preferences to header', () => {
    const legacy = parseSavedPreferences(
      JSON.stringify({
        widgets: {
          timezone: 'auto',
          theme: 'hidden',
          preferences: 'top',
          search: 'tabBar',
        },
        modules: { headerTheme: true, headerPreferences: true },
      })
    )
    expect(legacy.widgets.timezone).toBe('top')
    expect(legacy.widgets.theme).toBe('top')
    expect(legacy.widgets.preferences).toBe('top')
    // v3 undoes the old automatic horizontal "all widgets to tab bar" migration
    expect(legacy.widgets.search).toBe('top')
    expect(legacy.modules.headerTheme).toBe(false)
    expect(legacy.modules.headerPreferences).toBe(true)
    expect(legacy.schemaVersion).toBe(PREFERENCES_SCHEMA_VERSION)
    // A "hidden" timezone keeps its module off
    const hiddenTz = parseSavedPreferences(
      JSON.stringify({ widgets: { timezone: 'hidden' }, modules: { headerTimezone: true } })
    )
    expect(hiddenTz.modules.headerTimezone).toBe(false)
  })

  it('clamps out-of-range numbers', () => {
    const prefs = parseSavedPreferences(
      JSON.stringify({ sidebarWidth: 10, fontSize: 99, maxTabs: 999 })
    )
    expect(prefs.sidebarWidth).toBe(SIDEBAR_WIDTH_MIN)
    expect(prefs.fontSize).toBe(20)
    expect(prefs.maxTabs).toBe(30)
  })

  it('clamps the font size to the 10-20 range', () => {
    const tooSmall = parseSavedPreferences(JSON.stringify({ fontSize: 4 }))
    const tooLarge = parseSavedPreferences(JSON.stringify({ fontSize: 40 }))
    expect(tooSmall.fontSize).toBe(10)
    expect(tooLarge.fontSize).toBe(20)
  })

  it('validates login layout and accent colour', () => {
    expect(DEFAULT_PREFERENCES.loginLayout).toBe('right')
    expect(DEFAULT_PREFERENCES.loginPrimary).toBe('#7c3aed')
    expect(parseSavedPreferences(JSON.stringify({ loginLayout: 'center' })).loginLayout).toBe('center')
    expect(parseSavedPreferences(JSON.stringify({ loginLayout: 'invalid' })).loginLayout).toBe('right')
    expect(parseSavedPreferences(JSON.stringify({ loginPrimary: '#10b981' })).loginPrimary).toBe('#10b981')
    expect(parseSavedPreferences(JSON.stringify({ loginPrimary: 'nope' })).loginPrimary).toBe('#7c3aed')
  })

  it('only keeps the vertical and horizontal layout modes', () => {
    expect(parseSavedPreferences(JSON.stringify({ layoutMode: 'dual-menu' })).layoutMode).toBe(
      'vertical'
    )
    expect(parseSavedPreferences(JSON.stringify({ layoutMode: 'vertical' })).layoutMode).toBe(
      'vertical'
    )
    expect(parseSavedPreferences(JSON.stringify({ layoutMode: 'horizontal' })).layoutMode).toBe(
      'horizontal'
    )
  })

  it('maps the legacy simple tab style to plain and validates tab styles', () => {
    expect(parseSavedPreferences(JSON.stringify({ tabStyle: 'simple' })).tabStyle).toBe('plain')
    expect(parseSavedPreferences(JSON.stringify({ tabStyle: 'light' })).tabStyle).toBe('light')
    expect(parseSavedPreferences(JSON.stringify({ tabStyle: 'weird' })).tabStyle).toBe('google')
  })

  it('drops removed general and animation fields from legacy payloads', () => {
    const prefs = parseSavedPreferences(
      JSON.stringify({
        dynamicTitle: false,
        autoCheckUpdate: false,
        pageTransition: false,
        animationType: 2,
        watermark: true,
      })
    )
    expect(prefs).not.toHaveProperty('dynamicTitle')
    expect(prefs).not.toHaveProperty('autoCheckUpdate')
    expect(prefs).not.toHaveProperty('pageTransition')
    expect(prefs).not.toHaveProperty('animationType')
    expect(prefs.watermark).toBe(true)
  })
})

describe('clampSidebarWidth', () => {
  it('keeps values inside the allowed range', () => {
    expect(clampSidebarWidth(200)).toBe(200)
  })

  it('clamps to the boundaries', () => {
    expect(clampSidebarWidth(10)).toBe(SIDEBAR_WIDTH_MIN)
    expect(clampSidebarWidth(9999)).toBe(SIDEBAR_WIDTH_MAX)
  })

  it('falls back to the default for non-finite input', () => {
    expect(clampSidebarWidth(Number.NaN)).toBe(DEFAULT_PREFERENCES.sidebarWidth)
    expect(clampSidebarWidth(Number.POSITIVE_INFINITY)).toBe(DEFAULT_PREFERENCES.sidebarWidth)
  })
})

describe('resolveChrome', () => {
  it('honours the explicit light mode', () => {
    const state = resolveChrome(
      { themeMode: 'light', darkSidebar: true, darkHeader: true },
      true
    )
    expect(state.isDark).toBe(false)
    expect(state.darkSidebar).toBe(true)
    expect(state.darkHeader).toBe(true)
  })

  it('forces dark chrome in dark mode', () => {
    const state = resolveChrome(
      { themeMode: 'dark', darkSidebar: false, darkHeader: false },
      false
    )
    expect(state.isDark).toBe(true)
    expect(state.darkSidebar).toBe(true)
    expect(state.darkHeader).toBe(true)
  })

  it('follows the system preference in auto mode', () => {
    expect(
      resolveChrome(
        { themeMode: 'auto', darkSidebar: false, darkHeader: false },
        true
      ).isDark
    ).toBe(true)
    expect(
      resolveChrome(
        { themeMode: 'auto', darkSidebar: false, darkHeader: false },
        false
      ).isDark
    ).toBe(false)
  })
})

describe('colour helpers', () => {
  it('mixes a colour towards the target', () => {
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff')
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000')
  })

  it('returns the original colour for invalid input', () => {
    expect(mixHex('not-a-colour', '#ffffff', 0.5)).toBe('not-a-colour')
  })

  it('shades a colour darker and lighter', () => {
    expect(shadeHex('#808080', -1)).toBe('#000000')
    expect(shadeHex('#808080', 1)).toBe('#ffffff')
  })

  it('brightens the primary colour in dark mode', () => {
    const dark = resolveThemeColors('#0960bd', true)
    const light = resolveThemeColors('#0960bd', false)
    expect(dark.primary).not.toBe('#0960bd')
    expect(light.primary).toBe('#0960bd')
  })

  it('falls back to the default palette for an invalid primary', () => {
    expect(resolveThemeColors('nope', false).primary).toBe('#0960bd')
  })
})

describe('layout helpers', () => {
  it('knows which modes show the horizontal menu', () => {
    for (const mode of HORIZONTAL_MENU_MODES) {
      expect(showHorizontalMenu(mode)).toBe(true)
    }
    expect(showHorizontalMenu('vertical')).toBe(false)
  })

  it('hides the sidebar in horizontal mode only', () => {
    expect(showSidebarForMode('vertical')).toBe(true)
    expect(showSidebarForMode('horizontal')).toBe(false)
  })

  it('accepts every declared layout mode', () => {
    const modes: LayoutMode[] = ['vertical', 'horizontal']
    for (const mode of modes) {
      expect(typeof showHorizontalMenu(mode)).toBe('boolean')
      expect(typeof showSidebarForMode(mode)).toBe('boolean')
    }
  })

  it('resolves effective widget placements for both layouts', () => {
    const prefs = createDefaultPreferences()
    expect(resolveWidgetPlacement(prefs, 'timezone')).toBe('sidebar')
    expect(resolveWidgetPlacement({ ...prefs, layoutMode: 'horizontal' }, 'timezone')).toBe('top')
    expect(
      resolveWidgetPlacement({ ...prefs, widgetsToTabBar: true }, 'timezone')
    ).toBe('tabBar')
    expect(resolveWidgetPlacement(prefs, 'unknown')).toBeUndefined()
  })

  it('disables sidebar and breadcrumb settings in horizontal mode', () => {
    expect(showSidebarForMode('vertical')).toBe(true)
    expect(showSidebarForMode('horizontal')).toBe(false)
    expect(showBreadcrumbForMode('vertical')).toBe(true)
    expect(showBreadcrumbForMode('horizontal')).toBe(false)
  })

  it('defaults widgets-to-tab-bar to off and undoes legacy bulk migration', () => {
    expect(DEFAULT_PREFERENCES.widgetsToTabBar).toBe(false)
    const legacy = parseSavedPreferences(
      JSON.stringify({
        schemaVersion: 2,
        layoutMode: 'horizontal',
        widgets: {
          search: 'tabBar',
          theme: 'tabBar',
          timezone: 'tabBar',
          role: 'tabBar',
          preferences: 'tabBar',
        },
      })
    )
    expect(legacy.widgetsToTabBar).toBe(false)
    expect(legacy.widgets.search).toBe('top')
    expect(legacy.widgets.theme).toBe('top')
    expect(legacy.widgets.timezone).toBe('sidebar')
    expect(legacy.widgets.role).toBe('sidebar')
    expect(legacy.widgets.preferences).toBe('top')
    expect(legacy.schemaVersion).toBe(PREFERENCES_SCHEMA_VERSION)
  })

  it('moves the old default preferences placement from tab bar to header', () => {
    const migrated = parseSavedPreferences(
      JSON.stringify({
        schemaVersion: 3,
        widgets: { preferences: 'tabBar' },
      })
    )
    expect(migrated.widgets.preferences).toBe('top')
    expect(migrated.schemaVersion).toBe(PREFERENCES_SCHEMA_VERSION)
  })

  it('migrates the old horizontal-only toggle to the layout-independent key', () => {
    expect(parseSavedPreferences(JSON.stringify({ horizontalWidgetsToTabBar: true })).widgetsToTabBar).toBe(true)
    expect(
      parseSavedPreferences(
        JSON.stringify({ horizontalWidgetsToTabBar: true, widgetsToTabBar: false })
      ).widgetsToTabBar
    ).toBe(false)
  })

  it('moves every registered widget to the chosen placement and restores the snapshot', () => {
    const prefs = createDefaultPreferences()
    prefs.widgetsBackup = { ...prefs.widgets }
    applyWidgetsPlacement(prefs, 'tabBar')
    for (const widget of HEADER_WIDGET_META) {
      expect(prefs.widgets[widget.key]).toBe('tabBar')
    }
    restoreWidgetPlacements(prefs)
    expect(prefs.widgets).toEqual(DEFAULT_PREFERENCES.widgets)
    expect(prefs.widgetsBackup).toEqual({})
  })

  it('cycles the sidebar through expanded, collapsed and hidden', () => {
    expect(resolveSidebarDisplay(false, false)).toBe('expanded')
    expect(resolveSidebarDisplay(false, true)).toBe('collapsed')
    expect(resolveSidebarDisplay(true, false)).toBe('hidden')
    expect(resolveSidebarDisplay(true, true)).toBe('hidden')

    let state = resolveSidebarDisplay(false, false)
    state = nextSidebarDisplay(state)
    expect(state).toBe('collapsed')
    state = nextSidebarDisplay(state)
    expect(state).toBe('hidden')
    state = nextSidebarDisplay(state)
    expect(state).toBe('expanded')
  })
})

describe('scale helpers', () => {
  it('computes the font scale relative to the base size', () => {
    expect(resolveFontScale(FONT_SIZE_BASE)).toBe(1)
    expect(resolveFontScale(16)).toBeCloseTo(16 / FONT_SIZE_BASE, 4)
  })

  it('falls back to the base size for invalid input', () => {
    expect(resolveFontScale(Number.NaN)).toBe(1)
  })

  it('exposes a radius table for every radius option', () => {
    for (const key of ['0', '0.25', '0.5', '0.75', '1']) {
      expect(RADIUS_PX[key]).toBeTypeOf('number')
    }
  })
})

describe('built-in theme catalogue', () => {
  it('every built-in theme has a unique key and valid primary', () => {
    const keys = BUILTIN_THEMES.map((theme) => theme.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const theme of BUILTIN_THEMES) {
      if (theme.custom) continue
      expect(theme.primary).toMatch(/^#[0-9a-f]{6}$/i)
      expect(theme.color).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it('keeps only Default, Zinc Gray and Custom themes', () => {
    expect(BUILTIN_THEMES.map((theme) => theme.key)).toEqual(['default', 'zinc', 'custom'])
    expect(BUILTIN_THEMES.every((theme) => /^[ -~]+$/.test(theme.label))).toBe(true)
    expect(BUILTIN_THEMES[0].label).toBe('Default')
    expect(builtinThemePreset('zinc').label).toBe('Zinc Gray')
  })

  it('legacy removed themes fall back to the default theme', () => {
    expect(builtinThemePreset('sakura').key).toBe('default')
    const prefs = parseSavedPreferences(JSON.stringify({ builtinTheme: 'sakura' }))
    expect(prefs.builtinTheme).toBe('default')
  })

  it('provides a custom theme entry', () => {
    const custom = BUILTIN_THEMES.find((theme) => theme.key === 'custom')
    expect(custom).toBeDefined()
    expect(custom?.custom).toBe(true)
  })

  it('unknown keys fall back to the default theme', () => {
    expect(builtinThemePreset('nope').key).toBe('default')
  })
})

describe('custom accent colour', () => {
  it('accepts valid hex colours', () => {
    expect(resolveCustomPrimary('#ff6600')).toBe('#ff6600')
    expect(resolveCustomPrimary('#F60')).toBe('#F60')
    expect(resolveCustomPrimary('  #123456  ')).toBe('#123456')
  })

  it('invalid values fall back to the default primary', () => {
    expect(resolveCustomPrimary('')).toBe('#0960bd')
    expect(resolveCustomPrimary('red')).toBe('#0960bd')
    expect(resolveCustomPrimary('#12345')).toBe('#0960bd')
  })

  it('custom theme uses the user-picked colour', () => {
    expect(resolveThemePrimary('custom', '#ff6600')).toBe('#ff6600')
    expect(resolveThemePrimary('custom', 'bad')).toBe('#0960bd')
  })

  it('built-in themes ignore the custom colour', () => {
    expect(resolveThemePrimary('zinc', '#ff6600')).toBe('#434343')
    expect(resolveThemePrimary('nope', '#ff6600')).toBe('#0960bd')
  })

  it('custom colour persists and restores correctly', () => {
    const prefs = parseSavedPreferences(
      JSON.stringify({ builtinTheme: 'custom', customPrimary: '#ff6600' })
    )
    expect(prefs.builtinTheme).toBe('custom')
    expect(prefs.customPrimary).toBe('#ff6600')
  })
})

describe('active sidebar item background', () => {
  it('follows the theme colour in light mode', () => {
    expect(resolveSidebarActiveBg('#f5319d', false)).toBe('#f5319d')
    expect(resolveSidebarActiveBg('#0960bd', false)).toBe('#0960bd')
  })

  it('darkens a very light primary to keep white text readable', () => {
    const bg = resolveSidebarActiveBg('#fadb14', false)
    expect(bg).not.toBe('#fadb14')
    expect(relativeLuminance(bg)).toBeLessThan(relativeLuminance('#fadb14'))
  })

  it('uses a neutral fill in dark mode so the highlight matches the charcoal palette', () => {
    const bg = resolveSidebarActiveBg('#0960bd', true)
    expect(bg).toBe('#2e3033')
    // Independent of the accent colour
    expect(resolveSidebarActiveBg('#f5319d', true)).toBe('#2e3033')
  })

  it('invalid primary falls back to the default', () => {
    expect(resolveSidebarActiveBg('zzz', false)).toBe('#0960bd')
    expect(resolveSidebarActiveBg('zzz', true)).toBe('#2e3033')
  })
})

describe('widget ordering', () => {
  const known = HEADER_WIDGET_META.map((widget) => widget.key)

  it('defaults to the catalog order and survives persistence', () => {
    expect(DEFAULT_PREFERENCES.widgetOrder).toEqual(known)
    expect(parseSavedPreferences(null).widgetOrder).toEqual(known)
    const custom = ['logout', ...known.filter((key) => key !== 'logout')]
    expect(parseSavedPreferences(JSON.stringify({ widgetOrder: custom })).widgetOrder).toEqual(custom)
  })

  it('drops unknown/duplicate keys and appends missing catalog keys', () => {
    expect(normalizeWidgetOrder(['theme', 'theme', 'retired', 'logout', 42])).toEqual([
      'theme',
      'logout',
      ...known.filter((key) => key !== 'theme' && key !== 'logout'),
    ])
    expect(normalizeWidgetOrder('invalid')).toEqual(known)
  })

  it('moves a widget to the target position without mutating the original array', () => {
    const order = ['search', 'theme', 'locale', 'notice']
    expect(reorderWidgetOrder(order, 'search', 'notice')).toEqual(['theme', 'locale', 'notice', 'search'])
    expect(reorderWidgetOrder(order, 'notice', 'theme')).toEqual(['search', 'notice', 'theme', 'locale'])
    expect(reorderWidgetOrder(order, 'search', 'search')).toEqual(order)
    expect(reorderWidgetOrder(order, 'unknown', 'theme')).toEqual(order)
    expect(order).toEqual(['search', 'theme', 'locale', 'notice'])
  })

  it('sorts keyed items by the stored order', () => {
    const items = known.map((key) => ({ key, value: key })).reverse()
    expect(sortByWidgetOrder(items, known).map((item) => item.key)).toEqual(known)
  })
})
