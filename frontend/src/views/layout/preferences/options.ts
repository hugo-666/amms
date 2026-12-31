// Option catalogs for the preferences panel (display metadata only).

import type { LayoutMode, WidgetPlacement } from '@/config/preferences'
import { HEADER_WIDGET_META } from '@/views/layout/header/catalog'

export interface LayoutOption {
  key: LayoutMode
  /** i18n key under layout.modes */
  label: string
  kind: 'vertical' | 'horizontal'
}

export const LAYOUT_OPTIONS: LayoutOption[] = [
  { key: 'vertical', label: 'layout.modes.vertical', kind: 'vertical' },
  { key: 'horizontal', label: 'layout.modes.horizontal', kind: 'horizontal' },
]

// Built-in theme catalog (swatch color and effective primary share one source).
export type { ThemeSwatch } from '@/config/preferences'
export {
  BUILTIN_THEMES,
  builtinThemePreset,
  resolveCustomPrimary,
  resolveThemePrimary,
} from '@/config/preferences'

export interface PlacementOption {
  value: WidgetPlacement
  label: string
}

export interface WidgetOption {
  key: string
  /** i18n key under header.widgets */
  label: string
  placements: PlacementOption[]
}

// Every widget can sit in the header or at the end of the tab bar
export const WIDGET_PLACEMENT_OPTIONS: PlacementOption[] = [
  { value: 'top', label: 'common.placement.top' },
  { value: 'tabBar', label: 'common.placement.tabBar' },
]

// The timezone additionally supports sitting below the sidebar menu
export const TIMEZONE_PLACEMENT_OPTIONS: PlacementOption[] = [
  { value: 'top', label: 'common.placement.top' },
  { value: 'tabBar', label: 'common.placement.tabBar' },
  { value: 'sidebar', label: 'common.placement.sidebar' },
]

// Personal settings can also live inside the avatar menu
export const PREFERENCES_PLACEMENT_OPTIONS: PlacementOption[] = [
  { value: 'top', label: 'common.placement.top' },
  { value: 'tabBar', label: 'common.placement.tabBar' },
  { value: 'userMenu', label: 'common.placement.userMenu' },
]

// The role switcher supports both below the menu and inside the avatar menu
export const ROLE_PLACEMENT_OPTIONS: PlacementOption[] = [
  { value: 'top', label: 'common.placement.top' },
  { value: 'tabBar', label: 'common.placement.tabBar' },
  { value: 'sidebar', label: 'common.placement.sidebar' },
  { value: 'userMenu', label: 'common.placement.userMenu' },
]

// Sign out can also live inside the avatar menu
export const LOGOUT_PLACEMENT_OPTIONS: PlacementOption[] = [
  { value: 'top', label: 'common.placement.top' },
  { value: 'tabBar', label: 'common.placement.tabBar' },
  { value: 'userMenu', label: 'common.placement.userMenu' },
]

/** Placement choices of one widget */
export function placementOptionsFor(key: string): PlacementOption[] {
  if (key === 'timezone') return TIMEZONE_PLACEMENT_OPTIONS
  if (key === 'preferences') return PREFERENCES_PLACEMENT_OPTIONS
  if (key === 'role') return ROLE_PLACEMENT_OPTIONS
  if (key === 'logout') return LOGOUT_PLACEMENT_OPTIONS
  return WIDGET_PLACEMENT_OPTIONS
}

// Derived from the header widget registry to avoid duplicate catalogs.
export const WIDGET_OPTIONS: WidgetOption[] = HEADER_WIDGET_META.map((widget) => ({
  key: widget.key,
  label: widget.label,
  placements: placementOptionsFor(widget.key),
}))
