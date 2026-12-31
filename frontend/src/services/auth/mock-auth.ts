// Development-only auth mock. Loaded lazily only when
// `import.meta.env.DEV && VITE_AUTH_MODE === 'mock'` (see frontend/.env.development),
// so the UI stays usable without a local backend. Production builds never import this module.
import { i18n } from '@/locales'
import { ApiError } from '@/utils/request'
import type { CurrentUser, LoginPayload, LoginResult } from '@/types/auth'

interface MockAccount {
  password: string
  roles: string[]
  permissions: string[]
}

// Dev sample accounts (documented in frontend/README.md). Never present in production builds.
const ACCOUNTS: Record<string, MockAccount> = {
  admin: { password: '123456', roles: ['admin'], permissions: ['*'] },
  vben: {
    password: 'vben123',
    roles: ['engineer'],
    permissions: ['system:account:list', 'system:role:list'],
  },
  observer: { password: 'observer123', roles: ['observer'], permissions: [] },
}

const STORAGE_KEY = 'amms-mock-user'

const t = () => i18n.global.t

const unauthorized = () => new ApiError(t()('login.sessionExpired'), { code: 401, status: 401 })

export async function mockLogin(payload: LoginPayload): Promise<LoginResult> {
  const account = ACCOUNTS[payload.username]
  if (!account || account.password !== payload.password) {
    throw new ApiError(t()('login.failed'), { code: 401, status: 401 })
  }
  localStorage.setItem(STORAGE_KEY, payload.username)
  return { token: `mock-token-${payload.username}-${Date.now()}`, expiresIn: 1800 }
}

export async function mockMe(): Promise<CurrentUser> {
  const username = localStorage.getItem(STORAGE_KEY)
  const account = username ? ACCOUNTS[username] : undefined
  if (!username || !account) throw unauthorized()
  return {
    id: `mock-${username}`,
    username,
    nickname: username,
    tenantId: 'macau-skylink',
    company: 'Macau Skylink International Cargo Airlines',
    roles: account.roles,
    permissions: account.permissions,
    locale: 'en-US',
    timezone: 'Asia/Macau',
  }
}

export async function mockRefresh(): Promise<LoginResult> {
  const username = localStorage.getItem(STORAGE_KEY)
  if (!username || !ACCOUNTS[username]) throw unauthorized()
  return { token: `mock-token-${username}-${Date.now()}`, expiresIn: 1800 }
}

export function mockLogout(): void {
  localStorage.removeItem(STORAGE_KEY)
}
