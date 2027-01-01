import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useUserStore } from '../user'
import { usePermissionStore } from '../permission'
import type { CurrentUser, LoginPayload } from '@/types/auth'

const authServiceMock = vi.hoisted(() => ({
  login: vi.fn(),
  me: vi.fn(),
  logout: vi.fn(),
  refresh: vi.fn(),
}))

const menuLoad = vi.hoisted(() => vi.fn())

vi.mock('@/services/auth', () => ({ authService: authServiceMock, isMockAuth: true }))
vi.mock('@/stores/menu', () => ({ useMenuStore: () => ({ load: menuLoad }) }))

const PAYLOAD: LoginPayload = {
  tenant: 'macau-skylink',
  username: 'admin',
  password: 'secret',
}

const PROFILE: CurrentUser = {
  id: 'u1',
  username: 'admin',
  nickname: 'Administrator',
  tenantId: 'macau-skylink',
  company: 'Macau Skylink International Cargo Airlines',
  roles: ['admin'],
  permissions: ['*'],
  locale: 'en-US',
  timezone: 'Asia/Macau',
}

describe('User Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('logs in, stores the token and loads profile permissions', async () => {
    authServiceMock.login.mockResolvedValue({ token: 'tok-1' })
    authServiceMock.me.mockResolvedValue(PROFILE)
    const store = useUserStore()
    const permissionStore = usePermissionStore()

    await store.login(PAYLOAD)

    expect(authServiceMock.login).toHaveBeenCalledWith(PAYLOAD)
    expect(store.token).toBe('tok-1')
    expect(store.username).toBe('admin')
    expect(store.nickname).toBe('Administrator')
    expect(localStorage.getItem('amms-token')).toBe('tok-1')
    expect(localStorage.getItem('amms-username')).toBe('admin')
    expect(permissionStore.loaded).toBe(true)
    expect(permissionStore.roles).toEqual(['admin'])
    expect(permissionStore.hasPermission('system:user:list')).toBe(true)
  })

  it('propagates login failure and keeps the session empty', async () => {
    authServiceMock.login.mockRejectedValue(new Error('Invalid credentials'))
    const store = useUserStore()

    await expect(store.login(PAYLOAD)).rejects.toThrow('Invalid credentials')

    expect(store.token).toBeNull()
    expect(store.username).toBe('')
    expect(localStorage.getItem('amms-token')).toBeNull()
    expect(usePermissionStore().loaded).toBe(false)
  })

  it('drops the token when the profile cannot be loaded after login', async () => {
    authServiceMock.login.mockResolvedValue({ token: 'tok-1' })
    authServiceMock.me.mockRejectedValue(new Error('profile unavailable'))
    const store = useUserStore()

    await expect(store.login(PAYLOAD)).rejects.toThrow('profile unavailable')
    expect(store.token).toBeNull()
    expect(localStorage.getItem('amms-token')).toBeNull()
  })

  it('restores the token from storage and loads the profile later', async () => {
    localStorage.setItem('amms-token', 'stored-token')
    localStorage.setItem('amms-username', 'stored-user')
    setActivePinia(createPinia())
    authServiceMock.me.mockResolvedValue(PROFILE)

    const store = useUserStore()
    expect(store.token).toBe('stored-token')
    expect(store.username).toBe('stored-user')

    await store.fetchCurrentUser()
    expect(store.username).toBe('admin')
    expect(usePermissionStore().permissions).toEqual(['*'])
  })

  it('switches the active role, persists it and re-applies the narrowed profile', async () => {
    authServiceMock.me.mockResolvedValue(PROFILE)
    const store = useUserStore()
    await store.fetchCurrentUser()

    // Switch to admin: me() is re-fetched and the mock adapter narrows the profile.
    authServiceMock.me.mockResolvedValueOnce({ ...PROFILE, roles: ['admin'], permissions: ['system:user:list'] })
    await store.switchRole('admin')

    expect(localStorage.getItem('amms-mock-active-role')).toBe('admin')
    expect(store.activeRole).toBe('admin')
    expect(authServiceMock.me).toHaveBeenCalledTimes(2)
    expect(menuLoad).toHaveBeenCalledTimes(1)
    expect(usePermissionStore().roles).toEqual(['admin'])

    // Switch back to all roles clears the stored selection.
    await store.switchRole(null)
    expect(localStorage.getItem('amms-mock-active-role')).toBeNull()
    expect(store.activeRole).toBeNull()
  })

  it('refreshToken stores the renewed token and reports failure without throwing', async () => {
    authServiceMock.refresh.mockResolvedValueOnce({ token: 'tok-2' })
    const store = useUserStore()

    await expect(store.refreshToken()).resolves.toBe(true)
    expect(store.token).toBe('tok-2')
    expect(localStorage.getItem('amms-token')).toBe('tok-2')

    authServiceMock.refresh.mockRejectedValueOnce(new Error('expired'))
    await expect(store.refreshToken()).resolves.toBe(false)
    expect(store.token).toBe('tok-2')
  })

  it('logout clears local state immediately and calls the logout endpoint', async () => {
    authServiceMock.login.mockResolvedValue({ token: 'tok-1' })
    authServiceMock.me.mockResolvedValue(PROFILE)
    authServiceMock.logout.mockResolvedValue(undefined)
    const store = useUserStore()
    await store.login(PAYLOAD)

    store.logout()

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1)
    expect(store.token).toBeNull()
    expect(store.username).toBe('')
    expect(localStorage.getItem('amms-token')).toBeNull()
    expect(localStorage.getItem('amms-username')).toBeNull()
    expect(usePermissionStore().loaded).toBe(false)
  })
})
