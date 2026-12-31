import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import {
  MODULES,
  MODULE_KEYS,
  defaultModuleStates,
} from '@/modules'
import { setModulePolicy, setModulePolicyService } from '@/services/modules'
import { LocalModulePolicyService } from '@/services/modules'
import { usePreferencesStore } from '../preferences'
import { useModulesStore } from '../modules'

const PREFS_KEY = 'amms-preferences'

const storedModules = (): Record<string, boolean> => {
  const raw = localStorage.getItem(PREFS_KEY)
  return raw ? (JSON.parse(raw).modules ?? {}) : {}
}

describe('Modules Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    setModulePolicy({})
  })

  afterEach(() => {
    setModulePolicy({})
    setModulePolicyService(new LocalModulePolicyService())
  })

  it('exposes eight header modules with logout switched off by default', () => {
    const store = useModulesStore()
    expect(store.featureModules.length).toBe(MODULES.length - 8)
    expect(store.headerModules.length).toBe(8)
    expect(store.headerModules.map((mod) => mod.key)).toEqual([
      MODULE_KEYS.notificationCenter,
      MODULE_KEYS.headerSearch,
      MODULE_KEYS.headerPreferences,
      MODULE_KEYS.headerTheme,
      MODULE_KEYS.headerLocale,
      MODULE_KEYS.headerTimezone,
      MODULE_KEYS.headerRole,
      MODULE_KEYS.headerLogout,
    ])
    // Logout is an opt-in header tool (switched off by default)
    expect(store.enabled(MODULE_KEYS.headerLogout)).toBe(false)
    expect(store.headerDisabledCount).toBe(1)
    expect(store.enabled(MODULE_KEYS.headerSearch)).toBe(true)
    expect(store.enabled(MODULE_KEYS.chartComponents)).toBe(false)
  })

  it('updates a header switch, persists it and exposes it through headerStates', () => {
    const store = useModulesStore()
    expect(store.setEnabled(MODULE_KEYS.headerTheme, false)).toBe(true)
    expect(store.enabled(MODULE_KEYS.headerTheme)).toBe(false)
    expect(store.headerStates[MODULE_KEYS.headerTheme]).toBe(false)
    expect(store.headerDisabledCount).toBe(2)
    expect(storedModules()[MODULE_KEYS.headerTheme]).toBe(false)

    expect(store.toggle(MODULE_KEYS.headerTheme)).toBe(true)
    expect(store.enabled(MODULE_KEYS.headerTheme)).toBe(true)
    expect(store.headerStates[MODULE_KEYS.headerTheme]).toBe(true)
  })

  it('keeps user switches isolated from the platform policy', () => {
    setModulePolicy({ headerSearch: { enabled: false } })
    const store = useModulesStore()
    const prefsStore = usePreferencesStore()
    prefsStore.prefs.modules[MODULE_KEYS.headerSearch] = true
    expect(store.enabled(MODULE_KEYS.headerSearch)).toBe(false)
    expect(store.editable(MODULE_KEYS.headerSearch)).toBe(false)
    expect(store.setEnabled(MODULE_KEYS.headerSearch, true)).toBe(false)
  })

  it('honours locked policies and refuses toggling locked or experimental modules', () => {
    setModulePolicy({ headerLocale: { enabled: true, locked: true } })
    const store = useModulesStore()
    const prefsStore = usePreferencesStore()
    prefsStore.prefs.modules[MODULE_KEYS.headerLocale] = false
    expect(store.enabled(MODULE_KEYS.headerLocale)).toBe(true)
    expect(store.editable(MODULE_KEYS.headerLocale)).toBe(false)
    expect(store.setEnabled(MODULE_KEYS.headerLocale, false)).toBe(false)

    expect(store.editable(MODULE_KEYS.chartComponents)).toBe(false)
    expect(store.setEnabled(MODULE_KEYS.chartComponents, true)).toBe(false)
    expect(store.enabled(MODULE_KEYS.chartComponents)).toBe(false)
  })

  it('applies bulk updates and can restore catalogue defaults', () => {
    const store = useModulesStore()
    const applied = store.setMany({
      [MODULE_KEYS.headerTheme]: false,
      [MODULE_KEYS.headerRole]: false,
      [MODULE_KEYS.chartComponents]: true,
    })
    expect(applied).toBe(2)
    expect(store.enabled(MODULE_KEYS.headerTheme)).toBe(false)
    expect(store.enabled(MODULE_KEYS.headerRole)).toBe(false)
    expect(store.headerDisabledCount).toBe(3)

    store.resetUserSwitches()
    expect(store.headerDisabledCount).toBe(1)
    expect(store.enabled(MODULE_KEYS.headerRole)).toBe(true)
    expect(storedModules()).toEqual(defaultModuleStates())
    expect(store.editable(MODULE_KEYS.headerRole)).toBe(true)
  })

  it('refreshes the platform policy from the active service', async () => {
    setModulePolicyService({
      load: async (scope) => ({
        [MODULE_KEYS.headerLocale]: { enabled: false },
        ...(scope === 'admin' ? {} : {}),
      }),
    })
    const store = useModulesStore()
    await store.refreshPolicy('admin')
    expect(store.enabled(MODULE_KEYS.headerLocale)).toBe(false)
    expect(store.editable(MODULE_KEYS.headerLocale)).toBe(false)
    await store.refreshPolicy('guest')
    expect(store.enabled(MODULE_KEYS.headerLocale)).toBe(false)
  })
})
