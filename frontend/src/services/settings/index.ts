// Unified entry point for user settings.
// Business code only calls userSettings / getSettingsRepository, never localStorage directly,
// so switching to a database later only requires swapping the repository implementation here.

import { LocalSettingsRepository } from './local-repository'
import { HttpSettingsRepository } from './remote-repository'
import { DEFAULT_SCOPE, type SettingsRepository, type SettingsScope } from './types'

function createRepository(): SettingsRepository {
  const env = typeof import.meta !== 'undefined' ? import.meta.env : undefined
  const apiBase = env?.VITE_SETTINGS_API_BASE
  if (apiBase) return new HttpSettingsRepository({ apiBase })
  return new LocalSettingsRepository()
}

let repository: SettingsRepository = createRepository()
let activeScope: SettingsScope = DEFAULT_SCOPE

/** Set the current user scope; falls back to guest when logged out */
export function setSettingsScope(scope: string | null | undefined): void {
  activeScope = scope || DEFAULT_SCOPE
}

export function getSettingsScope(): SettingsScope {
  return activeScope
}

export function getSettingsRepository(): SettingsRepository {
  return repository
}

/** Only for tests or hot-swapping adapters at runtime */
export function setSettingsRepository(next: SettingsRepository): void {
  repository = next
}

export const userSettings = {
  get(key: string): string | null {
    return repository.getItem(activeScope, key)
  },
  set(key: string, value: string): void {
    repository.setItem(activeScope, key, value)
  },
  remove(key: string): void {
    repository.removeItem(activeScope, key)
  },
  clear(): void {
    repository.clear(activeScope)
  },
  async hydrate(): Promise<void> {
    await repository.hydrate?.(activeScope)
  },
  async flush(): Promise<void> {
    await repository.flush?.(activeScope)
  },
  /** Cross-account data such as auth always lives in the default scope */
  getGlobal(key: string): string | null {
    return repository.getItem(DEFAULT_SCOPE, key)
  },
  setGlobal(key: string, value: string): void {
    repository.setItem(DEFAULT_SCOPE, key, value)
  },
  removeGlobal(key: string): void {
    repository.removeItem(DEFAULT_SCOPE, key)
  },
}

export { LocalSettingsRepository, scopeStorageKey } from './local-repository'
export { HttpSettingsRepository } from './remote-repository'
export { DEFAULT_SCOPE, SETTING_KEYS } from './types'
export type { SettingKey, SettingsRepository, SettingsScope, SettingsValue } from './types'
