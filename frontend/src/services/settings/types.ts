// Type definitions for the user settings persistence layer.
// Every personal setting (preferences, tabs, role, workbench config, memos, ...) is stored per key,
// so local storage and a remote database share one interface; only the adapter changes later.

/** User scope: logged-in user id; DEFAULT_SCOPE when logged out */
export type SettingsScope = string

export const DEFAULT_SCOPE = 'guest'

/**
 * Stored value of one setting: a serialized string (usually JSON).
 * A database table can key on (scope, key), enabling incremental sync per field.
 */
export type SettingsValue = string | null

/** Setting keys are registered centrally for migration, cleanup and column mapping */
export const SETTING_KEYS = {
  preferences: 'amms-preferences',
  theme: 'amms-theme', // Legacy light/dark preference, read-only for migration
  token: 'amms-token',
  username: 'amms-username',
  role: 'amms-current-role',
  tabs: 'amms-tabs',
  history: 'amms-tab-history',
  workbenchConfig: 'amms-workbench-config',
  workbenchWidgets: 'amms-workbench-widgets',
  workbenchMemo: 'amms-workbench-memo',
} as const

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS]

/**
 * Repository interface: synchronous reads/writes avoid first-paint flicker,
 * while async hydrate / flush let a database adapter sync in the background.
 */
export interface SettingsRepository {
  /** Read one setting */
  getItem(scope: SettingsScope, key: string): SettingsValue
  /** Write one setting */
  setItem(scope: SettingsScope, key: string, value: string): void
  /** Remove one setting */
  removeItem(scope: SettingsScope, key: string): void
  /** Clear all personal settings of a scope */
  clear(scope: SettingsScope): void
  /** Pull from remote and overwrite local cache; a no-op for the local adapter */
  hydrate?(scope: SettingsScope): Promise<void>
  /** Push local changes to remote; a no-op for the local adapter */
  flush?(scope: SettingsScope): Promise<void>
}
