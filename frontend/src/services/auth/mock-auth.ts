// Development-only auth mock. Loaded lazily only when
// `import.meta.env.DEV && VITE_AUTH_MODE === 'mock'` (see frontend/.env.development),
// so the UI stays usable without a local backend. Production builds never import this module.
import { i18n } from '@/locales'
import { ApiError } from '@/utils/request'
import type { CurrentUser, LoginPayload, LoginResult } from '@/types/auth'
import { MOCK_ACCOUNT_ROLES, getMockRolePermissionCodes } from '@/services/roles/mock-roles'

interface MockAccount {
  password: string
}

// Dev sample accounts (documented in frontend/README.md). Never present in production builds.
// Each account is bound to one mock role (admin -> admin, vben -> engineer, observer -> observer)
// and inherits that role's permission codes, mirroring the backend seed data.
const ACCOUNTS: Record<string, MockAccount> = {
  admin: { password: '123456' },
  vben: { password: 'vben123' },
  observer: { password: 'observer123' },
  itops: { password: 'itops123' },
}

const STORAGE_KEY = 'amms-mock-user'

const t = () => i18n.global.t

const unauthorized = () => new ApiError(t()('login.sessionExpired'), { code: 401, status: 401 })

function rolesOf(username: string): string[] {
  const role = MOCK_ACCOUNT_ROLES[username]
  return role ? [role] : []
}

function permissionsOf(username: string): string[] {
  return rolesOf(username).flatMap((role) => getMockRolePermissionCodes(role))
}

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
    roles: rolesOf(username),
    permissions: permissionsOf(username),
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
