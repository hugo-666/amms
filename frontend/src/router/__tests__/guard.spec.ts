import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import router from '../index'
import type { CurrentUser } from '@/types/auth'

const authServiceMock = vi.hoisted(() => ({
  captcha: vi.fn(),
  login: vi.fn(),
  me: vi.fn(),
  logout: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/services/auth', () => ({ authService: authServiceMock }))

const profile = (permissions: string[]): CurrentUser => ({
  id: 'u1',
  username: 'engineer',
  nickname: 'Engineer',
  tenantId: 'macau-skylink',
  company: 'Macau Skylink International Cargo Airlines',
  roles: ['engineer'],
  permissions,
  locale: 'en-US',
  timezone: 'Asia/Macau',
})

/** Seed a stored token and a fresh pinia so the guard picks up a new session */
const startSession = (permissions: string[]) => {
  localStorage.setItem('amms-token', 'tok-1')
  localStorage.setItem('amms-username', 'engineer')
  setActivePinia(createPinia())
  authServiceMock.me.mockResolvedValue(profile(permissions))
}

describe('Router auth and permission guard', () => {
  beforeEach(async () => {
    localStorage.clear()
    setActivePinia(createPinia())
    authServiceMock.me.mockReset()
    await router.push('/login')
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('redirects anonymous visitors to login and keeps the target', async () => {
    await router.push('/system/account')
    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query.redirect).toBe('/system/account')
  })

  it('loads the profile on a page reload and allows a permitted route', async () => {
    startSession(['system:account:list'])
    await router.push('/system/account')
    expect(router.currentRoute.value.path).toBe('/system/account')
    expect(authServiceMock.me).toHaveBeenCalledTimes(1)
  })

  it('rejects a route when the session lacks the permission', async () => {
    startSession([])
    await router.push('/system/account')
    expect(router.currentRoute.value.path).toBe('/403')
  })

  it('lets permitted users stay inside the system section', async () => {
    startSession(['system:*'])
    await router.push('/system/log/operation')
    expect(router.currentRoute.value.path).toBe('/system/log/operation')
  })

  it('redirects signed-in users away from the login page', async () => {
    startSession([])
    await router.push('/workbench')
    expect(router.currentRoute.value.path).toBe('/workbench')

    await router.push('/login')
    expect(router.currentRoute.value.path).toBe('/workbench')
  })

  it('honours a safe redirect query after login', async () => {
    startSession(['system:account:list'])
    await router.push('/login?redirect=/system/account')
    expect(router.currentRoute.value.path).toBe('/system/account')
  })

  it('clears the session when the profile cannot be loaded', async () => {
    localStorage.setItem('amms-token', 'stale-token')
    setActivePinia(createPinia())
    authServiceMock.me.mockRejectedValue(new Error('unauthorized'))

    await router.push('/workbench')

    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query.redirect).toBe('/workbench')
    expect(localStorage.getItem('amms-token')).toBeNull()
  })
})
