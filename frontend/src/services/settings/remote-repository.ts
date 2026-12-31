// Database adapter skeleton: reads/writes personal settings over HTTP, Storage as offline cache.
// Enable it by setting VITE_SETTINGS_API_BASE and passing the adapter in index.ts.
//
// Backend contract:
//   GET  {apiBase}/users/{scope}/settings  -> 200 { "amms-preferences": "{...}", ... }
//   PUT  {apiBase}/users/{scope}/settings  <- 200 { "amms-preferences": "{...}", ... }
// Suggested table: user_settings(id, user_id, setting_key, value_json, updated_at, UNIQUE(user_id, setting_key))

import { LocalSettingsRepository } from './local-repository'
import type { SettingsRepository, SettingsScope } from './types'

export interface RemoteSettingsOptions {
  apiBase: string
  fetchImpl?: typeof fetch
  cache?: LocalSettingsRepository
}

export class HttpSettingsRepository implements SettingsRepository {
  private readonly apiBase: string
  private readonly fetchImpl: typeof fetch
  private readonly cache: LocalSettingsRepository

  constructor(options: RemoteSettingsOptions) {
    this.apiBase = options.apiBase.replace(/\/+$/, '')
    this.fetchImpl = options.fetchImpl ?? fetch
    this.cache = options.cache ?? new LocalSettingsRepository()
  }

  getItem(scope: SettingsScope, key: string) {
    return this.cache.getItem(scope, key)
  }

  setItem(scope: SettingsScope, key: string, value: string) {
    this.cache.setItem(scope, key, value)
  }

  removeItem(scope: SettingsScope, key: string) {
    this.cache.removeItem(scope, key)
  }

  clear(scope: SettingsScope) {
    this.cache.clear(scope)
  }

  /** Fetch remote settings and merge into local cache (missing remote keys keep local values) */
  async hydrate(scope: SettingsScope): Promise<void> {
    const url = `${this.apiBase}/users/${encodeURIComponent(scope)}/settings`
    const res = await this.fetchImpl(url, { credentials: 'include' })
    if (!res.ok) throw new Error(`Failed to load settings: ${res.status}`)
    const payload = (await res.json()) as Record<string, unknown>
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return
    for (const [key, value] of Object.entries(payload)) {
      if (value === null || value === undefined) continue
      this.cache.setItem(scope, key, typeof value === 'string' ? value : JSON.stringify(value))
    }
  }

  /** Push all local settings of the current scope to remote (later: dirty-field incremental sync) */
  async flush(scope: SettingsScope): Promise<void> {
    const payload = this.cache.entries(scope)
    const url = `${this.apiBase}/users/${encodeURIComponent(scope)}/settings`
    const res = await this.fetchImpl(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error(`Failed to save settings: ${res.status}`)
  }
}
