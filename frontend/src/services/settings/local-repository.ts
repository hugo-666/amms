// Local settings repository: Storage-based, scoped per user, with legacy global key migration.
// The default scope keeps legacy key names for seamless migration of existing data.

import {
  DEFAULT_SCOPE,
  SETTING_KEYS,
  type SettingsRepository,
  type SettingsScope,
  type SettingsValue,
} from './types'

export function scopeStorageKey(scope: SettingsScope, key: string): string {
  return scope === DEFAULT_SCOPE ? key : `${key}::${scope}`
}

export class LocalSettingsRepository implements SettingsRepository {
  private readonly storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

  constructor(
    storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'> =
      typeof localStorage !== 'undefined' ? localStorage : ({} as never)
  ) {
    this.storage = storage
  }

  getItem(scope: SettingsScope, key: string): SettingsValue {
    const scoped = scopeStorageKey(scope, key)
    const value = this.storage.getItem(scoped)
    if (value !== null || scope === DEFAULT_SCOPE) return value

    // Migrate legacy global settings on the first access as a logged-in user
    const legacy = this.storage.getItem(key)
    if (legacy !== null) {
      this.storage.setItem(scoped, legacy)
      return legacy
    }
    return null
  }

  setItem(scope: SettingsScope, key: string, value: string): void {
    this.storage.setItem(scopeStorageKey(scope, key), value)
  }

  removeItem(scope: SettingsScope, key: string): void {
    this.storage.removeItem(scopeStorageKey(scope, key))
  }

  /** List all settings of a scope (returns raw keys without the scope suffix) */
  entries(scope: SettingsScope): Record<string, string> {
    const result: Record<string, string> = {}
    const suffix = `::${scope}`
    for (let i = 0; i < this.storage.length; i++) {
      const name = this.storage.key(i)
      if (!name) continue
      if (scope === DEFAULT_SCOPE) {
        if (name.startsWith('amms-') && !name.includes('::')) {
          const value = this.storage.getItem(name)
          if (value !== null) result[name] = value
        }
      } else if (name.endsWith(suffix)) {
        const value = this.storage.getItem(name)
        if (value !== null) result[name.slice(0, -suffix.length)] = value
      }
    }
    return result
  }

  clear(scope: SettingsScope): void {
    for (const key of Object.values(SETTING_KEYS)) {
      this.storage.removeItem(scopeStorageKey(scope, key))
      if (scope !== DEFAULT_SCOPE) this.storage.removeItem(key)
    }

    // Remove other extension keys of this scope (e.g. future component-private settings)
    const prefixSuffix = `::${scope}`
    const keysToRemove: string[] = []
    for (let i = 0; i < this.storage.length; i++) {
      const name = this.storage.key(i)
      if (name && name.endsWith(prefixSuffix)) keysToRemove.push(name)
    }
    for (const name of keysToRemove) this.storage.removeItem(name)
  }
}
