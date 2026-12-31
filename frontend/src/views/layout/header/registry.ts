// Header widget registry: pure data catalogue plus icon/panel bindings; visibility comes from preferences.
// To add a widget: 1) register it in catalog.ts; 2) bind a component here; 3) add parent action logic.

import { defineAsyncComponent, type Component } from 'vue'
import {
  LogOut,
  Moon,
  Search,
  Sun,
  UserCog,
} from 'lucide-vue-next'
import { HEADER_WIDGET_META, type HeaderWidgetMeta } from './catalog'

// Lazily loaded: panel chunks are only requested when their widget is actually shown.
const LocaleWidget = defineAsyncComponent(() => import('../LocaleWidget.vue'))
const NotificationPanel = defineAsyncComponent(() => import('../NotificationPanel.vue'))
const TimezoneWidget = defineAsyncComponent(() => import('../TimezoneWidget.vue'))
const RoleWidget = defineAsyncComponent(() => import('../RoleWidget.vue'))

export interface HeaderWidgetDescriptor extends HeaderWidgetMeta {
  /** Icon used by the icon button */
  icon?: Component
  /** Widget whose icon changes with the light/dark state */
  dynamicIcon?: { light: Component; dark: Component }
  /** Widget rendered as a standalone component (e.g. notification panel) */
  panel?: Component
}

const WIDGET_BINDINGS: Record<string, Partial<HeaderWidgetDescriptor>> = {
  search: { icon: Search },
  preferences: { icon: UserCog },
  theme: { dynamicIcon: { light: Moon, dark: Sun } },
  locale: { panel: LocaleWidget },
  // Icon-only trigger that opens a timezone picker popover
  timezone: { panel: TimezoneWidget },
  // Icon-only trigger that opens a role switcher popover
  role: { panel: RoleWidget },
  notice: { panel: NotificationPanel },
  logout: { icon: LogOut },
}

export const HEADER_WIDGETS: HeaderWidgetDescriptor[] = HEADER_WIDGET_META.map((meta) => ({
  ...meta,
  ...WIDGET_BINDINGS[meta.key],
}))

export function findHeaderWidget(key: string): HeaderWidgetDescriptor | undefined {
  return HEADER_WIDGETS.find((w) => w.key === key)
}
