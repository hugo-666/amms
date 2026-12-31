import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  LocalSettingsRepository,
  HttpSettingsRepository,
  DEFAULT_SCOPE,
  SETTING_KEYS,
  setSettingsScope,
  getSettingsScope,
  setSettingsRepository,
  getSettingsRepository,
  userSettings,
  scopeStorageKey,
} from '..'

describe('LocalSettingsRepository', () => {
  const repo = new LocalSettingsRepository()

  beforeEach(() => {
    localStorage.clear()
    setSettingsScope(DEFAULT_SCOPE)
    setSettingsRepository(repo)
  })

  it('default scope keeps legacy keys for backward compatibility', () => {
    localStorage.setItem(SETTING_KEYS.preferences, '{"themeMode":"dark"}')
    expect(repo.getItem(DEFAULT_SCOPE, SETTING_KEYS.preferences)).toBe('{"themeMode":"dark"}')
    repo.setItem(DEFAULT_SCOPE, SETTING_KEYS.role, 'Administrator')
    expect(localStorage.getItem(SETTING_KEYS.role)).toBe('Administrator')
  })

  it('settings are isolated per user scope', () => {
    repo.setItem('admin', SETTING_KEYS.role, 'Administrator')
    repo.setItem('vben', SETTING_KEYS.role, 'Observer')
    expect(repo.getItem('admin', SETTING_KEYS.role)).toBe('Administrator')
    expect(repo.getItem('vben', SETTING_KEYS.role)).toBe('Observer')
    expect(repo.getItem(DEFAULT_SCOPE, SETTING_KEYS.role)).toBeNull()
    expect(localStorage.getItem(scopeStorageKey('admin', SETTING_KEYS.role))).toBe('Administrator')
  })

  it('migrates legacy global settings on first access as a logged-in user', () => {
    localStorage.setItem(SETTING_KEYS.preferences, '{"fontSize":16}')
    expect(repo.getItem('admin', SETTING_KEYS.preferences)).toBe('{"fontSize":16}')
    expect(localStorage.getItem(scopeStorageKey('admin', SETTING_KEYS.preferences))).toBe(
      '{"fontSize":16}'
    )
    // Changing a user's own settings does not touch the legacy global value
    repo.setItem('admin', SETTING_KEYS.preferences, '{"fontSize":18}')
    expect(localStorage.getItem(SETTING_KEYS.preferences)).toBe('{"fontSize":16}')
  })

  it('clearing one scope does not affect other users', () => {
    repo.setItem('admin', SETTING_KEYS.role, 'Administrator')
    repo.setItem('vben', SETTING_KEYS.role, 'Observer')
    repo.clear('admin')
    expect(repo.getItem('admin', SETTING_KEYS.role)).toBeNull()
    expect(repo.getItem('vben', SETTING_KEYS.role)).toBe('Observer')
  })

  it('can enumerate all settings of a scope', () => {
    repo.setItem('admin', SETTING_KEYS.role, 'Administrator')
    repo.setItem('admin', 'amms-custom-widget', '{"enabled":true}')
    repo.setItem('vben', SETTING_KEYS.role, 'Observer')
    expect(repo.entries('admin')).toEqual({
      [SETTING_KEYS.role]: 'Administrator',
      'amms-custom-widget': '{"enabled":true}',
    })
  })
})

describe('userSettings facade', () => {
  const repo = new LocalSettingsRepository()

  beforeEach(() => {
    localStorage.clear()
    setSettingsScope(DEFAULT_SCOPE)
    setSettingsRepository(repo)
  })

  it('reads and writes follow the active scope after switching', () => {
    userSettings.set('amms-demo', 'guest-value')
    setSettingsScope('admin')
    expect(getSettingsScope()).toBe('admin')
    // First access migrates legacy global settings
    expect(userSettings.get('amms-demo')).toBe('guest-value')
    userSettings.set('amms-demo', 'admin-value')
    expect(userSettings.get('amms-demo')).toBe('admin-value')
    setSettingsScope(DEFAULT_SCOPE)
    expect(userSettings.get('amms-demo')).toBe('guest-value')
  })

  it('legacy global settings never overwrite user-specific ones', () => {
    setSettingsScope('admin')
    userSettings.set('amms-demo', 'admin-value')
    setSettingsScope(DEFAULT_SCOPE)
    userSettings.set('amms-demo', 'guest-value')
    setSettingsScope('admin')
    expect(userSettings.get('amms-demo')).toBe('admin-value')
  })

  it('auth data uses the global scope, unaffected by user switching', () => {
    userSettings.setGlobal(SETTING_KEYS.token, 'token-1')
    setSettingsScope('admin')
    expect(userSettings.getGlobal(SETTING_KEYS.token)).toBe('token-1')
    userSettings.removeGlobal(SETTING_KEYS.token)
    expect(userSettings.getGlobal(SETTING_KEYS.token)).toBeNull()
  })

  it('can hot-swap to a remote repository implementation', () => {
    const remote = new HttpSettingsRepository({ apiBase: 'https://api.example.test' })
    setSettingsRepository(remote)
    expect(getSettingsRepository()).toBe(remote)
  })
})

describe('HttpSettingsRepository', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('pulls remote settings into the local cache', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ [SETTING_KEYS.role]: 'Administrator', extra: { enabled: true } }),
    })
    const remote = new HttpSettingsRepository({
      apiBase: 'https://api.example.test/',
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    remote.setItem('admin', 'amms-local-only', 'keep-me')
    await remote.hydrate('admin')
    expect(remote.getItem('admin', SETTING_KEYS.role)).toBe('Administrator')
    expect(remote.getItem('admin', 'extra')).toBe('{"enabled":true}')
    expect(remote.getItem('admin', 'amms-local-only')).toBe('keep-me')
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/users/admin/settings', {
      credentials: 'include',
    })
  })

  it('pushes local settings to remote', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    const remote = new HttpSettingsRepository({
      apiBase: 'https://api.example.test',
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    remote.setItem('admin', SETTING_KEYS.role, 'Planner')
    await remote.flush('admin')
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.test/users/admin/settings',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ [SETTING_KEYS.role]: 'Planner' }),
      })
    )
  })
})
