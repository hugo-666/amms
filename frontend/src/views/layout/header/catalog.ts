// Pure data catalog of header widgets (no Vue component or style dependencies).
// Every header widget is bound to a module key so it can be switched off per account
// and gated by backend policy; visibility also follows the placement preference.

import { MODULE_KEYS } from '@/modules'

export interface HeaderWidgetMeta {
  /** Matches keys in Preferences.widgets */
  key: string
  /** i18n key under header.widgets */
  label: string
  /** Module that gates this widget; hidden while the module is switched off */
  module: string
}

export const HEADER_WIDGET_META: HeaderWidgetMeta[] = [
  { key: 'search', label: 'header.widgets.search', module: MODULE_KEYS.headerSearch },
  { key: 'preferences', label: 'header.widgets.preferences', module: MODULE_KEYS.headerPreferences },
  { key: 'theme', label: 'header.widgets.theme', module: MODULE_KEYS.headerTheme },
  { key: 'locale', label: 'header.widgets.locale', module: MODULE_KEYS.headerLocale },
  { key: 'timezone', label: 'header.widgets.timezone', module: MODULE_KEYS.headerTimezone },
  { key: 'role', label: 'header.widgets.role', module: MODULE_KEYS.headerRole },
  { key: 'notice', label: 'header.widgets.notice', module: MODULE_KEYS.notificationCenter },
  { key: 'logout', label: 'header.widgets.logout', module: MODULE_KEYS.headerLogout },
]
