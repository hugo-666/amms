import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { ROLE_KEYS, useRoleStore } from '../role'
import { SETTING_KEYS } from '@/services/settings'

describe('Role Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('defaults to the first role and ignores unknown saved values', () => {
    expect(useRoleStore().currentRole).toBe(ROLE_KEYS[0])
    localStorage.setItem(SETTING_KEYS.role, 'unknown-role')
    expect(useRoleStore().currentRole).toBe(ROLE_KEYS[0])
  })

  it('restores a persisted role and shares updates across store instances', () => {
    localStorage.setItem(SETTING_KEYS.role, 'planner')
    const first = useRoleStore()
    const second = useRoleStore()
    expect(first.currentRole).toBe('planner')
    first.setRole('engineer')
    expect(second.currentRole).toBe('engineer')
    expect(localStorage.getItem(SETTING_KEYS.role)).toBe('engineer')
  })

  it('reloads the role after an account scope switch', () => {
    const store = useRoleStore()
    store.setRole('observer')
    localStorage.setItem(SETTING_KEYS.role, 'admin')
    store.reload()
    expect(store.currentRole).toBe('admin')
  })
})
