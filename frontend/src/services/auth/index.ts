// Auth adapter used by the user store and the login page.
// Default: real API (src/api/auth.ts). In local development VITE_AUTH_MODE=mock
// swaps in a lazily loaded placeholder so the UI works without a backend.
import { authApi } from '@/api'
import type { CurrentUser, LoginPayload, LoginResult } from '@/types/auth'

const useMockAuth = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === 'mock'

/** True when the dev mock auth adapter is active (client-side role switching available). */
export const isMockAuth = useMockAuth

const mock = () => import('./mock-auth')

export const authService = {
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
