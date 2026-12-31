import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePermissionStore } from '../permission'

describe('Permission store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('starts empty and unloaded', () => {
    const store = usePermissionStore()
    expect(store.loaded).toBe(false)
    expect(store.roles).toEqual([])
    expect(store.permissions).toEqual([])
    expect(store.hasPermission('system:account:list')).toBe(false)
  })

  it('treats empty requirements as unrestricted', () => {
    const store = usePermissionStore()
    expect(store.hasPermission()).toBe(true)
    expect(store.hasPermission([])).toBe(true)
    expect(store.hasRole()).toBe(true)
    expect(store.canAccess({})).toBe(true)
  })

  it('matches exact codes and single-string requirements', () => {
    const store = usePermissionStore()
    store.apply(['engineer'], ['system:account:list'])
    expect(store.hasPermission('system:account:list')).toBe(true)
    expect(store.hasPermission('system:role:list')).toBe(false)
    expect(store.hasPermission(['system:role:list', 'system:account:list'])).toBe(true)
    expect(store.hasPermission('system:*')).toBe(false)
  })

  it('supports the global and prefix wildcards', () => {
    const store = usePermissionStore()
    store.apply([], ['system:*'])
    expect(store.hasPermission('system:account:list')).toBe(true)
    expect(store.hasPermission('system:log:operation:list')).toBe(true)
    expect(store.hasPermission('market:moduhub:list')).toBe(false)

    store.apply([], ['*'])
    expect(store.hasPermission('anything:at:all')).toBe(true)
  })

  it('requires both roles and permissions when both are declared', () => {
    const store = usePermissionStore()
    store.apply(['admin'], ['system:account:list'])
    expect(store.canAccess({ roles: ['admin'] })).toBe(true)
    expect(store.canAccess({ roles: ['observer'] })).toBe(false)
    expect(store.canAccess({ roles: ['admin'], permissions: ['system:account:list'] })).toBe(true)
    expect(store.canAccess({ roles: ['admin'], permissions: ['system:role:list'] })).toBe(false)
    expect(store.canAccess({ permissions: ['system:account:list'] })).toBe(true)
  })

  it('reset clears roles, permissions and the loaded flag', () => {
    const store = usePermissionStore()
    store.apply(['admin'], ['*'])
    store.reset()
    expect(store.loaded).toBe(false)
    expect(store.roles).toEqual([])
    expect(store.permissions).toEqual([])
    expect(store.hasPermission('system:account:list')).toBe(false)
  })
})
