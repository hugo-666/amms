// Development-only auth mock. Loaded lazily only when
// `import.meta.env.DEV && VITE_AUTH_MODE === 'mock'` (see frontend/.env.development),
// so the UI stays usable without a backend. Production builds never include this module.
// Accounts live in the mock user store (user-admin/mock-users.ts) so the /system/user page
// and the login flow stay in sync: created users can sign in, disabled/deleted users cannot.
import { i18n } from '@/locales'
import { ApiError } from '@/utils/request'
import type { CurrentUser, LoginPayload, LoginResult } from '@/types/auth'
import { getMockRolePermissionCodes } from '@/services/roles/mock-roles'
import { authenticateMockUser, findMockUserByUsername } from '@/services/user-admin/mock-users'

const STORAGE_KEY = 'amms-mock-user'
/** Optional single active role; empty = the union of all granted roles. */
const ACTIVE_ROLE_KEY = 'amms-mock-active-role'

export function readActiveRole(): string | null {
  return localStorage.getItem(ACTIVE_ROLE_KEY)
}

export function writeActiveRole(role: string | null): void {
  if (role) localStorage.setItem(ACTIVE_ROLE_KEY, role)
  else localStorage.removeItem(ACTIVE_ROLE_KEY)
}

const t = () => i18n.global.t

const unauthorized = () => new ApiError(t()('login.sessionExpired'), { code: 401, status: 401 })

function permissionsOf(roleCodes: string[]): string[] {
  return roleCodes.flatMap((role) => getMockRolePermissionCodes(role))
}

export async function mockLogin(payload: LoginPayload): Promise<LoginResult> {
  const account = authenticateMockUser(payload.username, payload.password)
  if (!account) {
    throw new ApiError(t()('login.failed'), { code: 401, status: 401 })
  }
  localStorage.setItem(STORAGE_KEY, account.username)
  // A stale active role from a previous session must not leak into the new one.
  writeActiveRole(null)
  return { token: `mock-token-${account.username}-${Date.now()}`, expiresIn: 1800 }
}

export async function mockMe(): Promise<CurrentUser> {
  const username = localStorage.getItem(STORAGE_KEY)
  const account = username ? findMockUserByUsername(username) : undefined
  if (!username || !account) throw unauthorized()
  // Active role (if still granted) narrows the session to that role only;
  // logging back in or clearing the switcher restores the full union.
  const activeRole = readActiveRole()
  const roles = activeRole && account.roleCodes.includes(activeRole) ? [activeRole] : [...account.roleCodes]
  return {
    id: `mock-${account.username}`,
    username: account.username,
    nickname: account.nickname,
    tenantId: 'macau-skylink',
    company: 'Macau Skylink International Cargo Airlines',
    roles,
    grantedRoles: [...account.roleCodes],
    permissions: permissionsOf(roles),
    locale: 'en-US',
    timezone: 'Asia/Macau',
  }
}

export async function mockRefresh(): Promise<LoginResult> {
  const username = localStorage.getItem(STORAGE_KEY)
  const account = username ? findMockUserByUsername(username) : undefined
  if (!username || !account) throw unauthorized()
  return { token: `mock-token-${username}-${Date.now()}`, expiresIn: 1800 }
}

export function mockLogout(): void {
  localStorage.removeItem(STORAGE_KEY)
  writeActiveRole(null)
}
