import { describe, it, expect } from 'vitest'
import { DEFAULT_PREFERENCES } from '@/config/preferences'
import { MODULES, defaultModuleStates } from '@/modules'
import {
  LOGOUT_PLACEMENT_OPTIONS,
  PREFERENCES_PLACEMENT_OPTIONS,
  ROLE_PLACEMENT_OPTIONS,
  TIMEZONE_PLACEMENT_OPTIONS,
  WIDGET_OPTIONS,
  WIDGET_PLACEMENT_OPTIONS,
  placementOptionsFor,
} from '../options'
import { HEADER_WIDGET_META } from '@/views/layout/header/catalog'
import { findHeaderWidget } from '@/views/layout/header/registry'
import {
  ALL_WIDGETS,
  BUSINESS_WIDGETS,
  PERSONAL_WIDGETS,
  WIDGET_COMPONENTS,
  findWidget,
  resolveWidgetComponent,
} from '@/views/workbench/widgets/registry'

describe('component registries and preferences contract', () => {
  it('header widget catalogue matches the default widgets settings', () => {
    const keys = HEADER_WIDGET_META.map((w) => w.key)
    expect(keys).toEqual(Object.keys(DEFAULT_PREFERENCES.widgets))
    expect(WIDGET_OPTIONS.map((o) => o.key)).toEqual(keys)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('workbench card catalogue, async components and default card settings match', () => {
    const keys = ALL_WIDGETS.map((w) => w.key)
    expect(keys).toEqual([...BUSINESS_WIDGETS, ...PERSONAL_WIDGETS].map((w) => w.key))
    expect([...keys].sort()).toEqual(Object.keys(WIDGET_COMPONENTS).sort())
    expect([...keys].sort()).toEqual(Object.keys(DEFAULT_PREFERENCES.cardModules).sort())
    expect([...DEFAULT_PREFERENCES.cardOrder].sort()).toEqual([...keys].sort())
  })

  it('module catalogue matches the default enabled state', () => {
    expect(MODULES.map((m) => m.key)).toEqual(Object.keys(DEFAULT_PREFERENCES.modules))
    expect(DEFAULT_PREFERENCES.modules).toEqual(defaultModuleStates())
  })

  it('every header widget is gated by its own module in the catalogue', () => {
    const headerModules = MODULES.filter((m) => m.group === 'header').map((m) => m.key)
    const boundModules = HEADER_WIDGET_META.map((w) => w.module)
    expect(boundModules.every(Boolean)).toBe(true)
    expect([...boundModules].sort()).toEqual([...headerModules].sort())
  })

  it('offers the right placements for every widget', () => {
    expect(WIDGET_PLACEMENT_OPTIONS.map((o) => o.value)).toEqual(['top', 'tabBar'])
    for (const widget of HEADER_WIDGET_META) {
      const placements = placementOptionsFor(widget.key).map((o) => o.value)
      if (widget.key === 'timezone') expect(placements).toEqual(['top', 'tabBar', 'sidebar'])
      else if (widget.key === 'preferences') expect(placements).toEqual(['top', 'tabBar', 'userMenu'])
      else if (widget.key === 'role') expect(placements).toEqual(['top', 'tabBar', 'sidebar', 'userMenu'])
      else if (widget.key === 'logout') expect(placements).toEqual(['top', 'tabBar', 'userMenu'])
      else expect(placements).toEqual(['top', 'tabBar'])
    }
    // Personal settings defaults to the tab bar; timezone and role default below the menu
    expect(DEFAULT_PREFERENCES.widgets.preferences).toBe('top')
    expect(DEFAULT_PREFERENCES.widgets.timezone).toBe('sidebar')
    expect(DEFAULT_PREFERENCES.widgets.role).toBe('sidebar')
  })

  it('offers three placements for the timezone and binds it to an icon-only popover', () => {
    expect(TIMEZONE_PLACEMENT_OPTIONS.map((o) => o.value)).toEqual(['top', 'tabBar', 'sidebar'])
    expect(placementOptionsFor('timezone')).toBe(TIMEZONE_PLACEMENT_OPTIONS)
    expect(placementOptionsFor('search')).toBe(WIDGET_PLACEMENT_OPTIONS)
    const timezone = findHeaderWidget('timezone')
    expect(timezone?.panel).toBeDefined()
    expect(timezone?.icon).toBeUndefined()
  })

  it('supports the user menu for preferences and both below-menu slots for role', () => {
    expect(PREFERENCES_PLACEMENT_OPTIONS.map((o) => o.value)).toEqual(['top', 'tabBar', 'userMenu'])
    expect(ROLE_PLACEMENT_OPTIONS.map((o) => o.value)).toEqual([
      'top',
      'tabBar',
      'sidebar',
      'userMenu',
    ])
    expect(placementOptionsFor('preferences')).toBe(PREFERENCES_PLACEMENT_OPTIONS)
    expect(placementOptionsFor('role')).toBe(ROLE_PLACEMENT_OPTIONS)
    expect(LOGOUT_PLACEMENT_OPTIONS.map((o) => o.value)).toEqual(['top', 'tabBar', 'userMenu'])
    expect(placementOptionsFor('logout')).toBe(LOGOUT_PLACEMENT_OPTIONS)
    const role = findHeaderWidget('role')
    expect(role?.panel).toBeDefined()
    expect(role?.icon).toBeUndefined()
  })

  it('every registered workbench card resolves to a standalone component', () => {
    for (const widget of ALL_WIDGETS) {
      expect(findWidget(widget.key)).toBe(widget)
      expect(resolveWidgetComponent(widget.key)).toBeDefined()
    }
    expect(resolveWidgetComponent('unknown-widget')).toBeUndefined()
  })
})
