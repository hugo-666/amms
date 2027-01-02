// Auth adapter used by the user store and the login page.
// Default: real API (src/api/auth.ts). In local development VITE_AUTH_MODE=mock
// swaps in a lazily loaded placeholder so the UI works without a backend.
import { authApi } from '@/api'
import type { CurrentUser, LoginPayload, LoginResult, PublicTenant } from '@/types/auth'

const useMockAuth = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === 'mock'

const mock = () => import('./mock-auth')

export const authService = {
  async tenants(): Promise<PublicTenant[]> {
    if (useMockAuth) {
      const platform = await import('../platform-admin/mock-platform')
      return (await platform.mockTenants())
        .filter((tenant) => tenant.status === 1)
        .map((tenant) => ({ code: tenant.code, name: tenant.name, nameEn: tenant.nameEn ?? null }))
    }
    return authApi.tenants()
  },
  async login(payload: LoginPayload): Promise<LoginResult> {
    if (useMockAuth) return (await mock()).mockLogin(payload)
    return authApi.login(payload)
  },
  async me(): Promise<CurrentUser> {
    if (useMockAuth) return (await mock()).mockMe()
    return authApi.me()
  },
  async logout(): Promise<void> {
    if (useMockAuth) {
      ;(await mock()).mockLogout()
      return
    }
    await authApi.logout()
  },
  async refresh(): Promise<LoginResult> {
    if (useMockAuth) return (await mock()).mockRefresh()
    return authApi.refresh()
  },
}
