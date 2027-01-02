// Development-only auth mock. Loaded lazily only when
// `import.meta.env.DEV && VITE_AUTH_MODE === 'mock'` (see frontend/.env.development),
// so the UI stays usable without a backend. Production builds never include this module.
// Accounts live in the mock user store (user-admin/mock-users.ts) so the /system/user page
// and the login flow stay in sync: created users can sign in, disabled/deleted users cannot.
import { i18n } from '@/locales'
import { ApiError } from '@/utils/request'
import type { CurrentUser, LoginPayload, LoginResult } from '@/types/auth'
import { getMockRoleNames, getMockRolePermissionCodes } from '@/services/roles/mock-roles'
import { authenticateMockUser, findMockUserByUsername } from '@/services/user-admin/mock-users'
const STORAGE_KEY = 'amms-mock-user'
const TENANT_KEY = 'amms-mock-tenant'

const t = () => i18n.global.t

const unauthorized = () => new ApiError(t()('login.sessionExpired'), { code: 401, status: 401 })

function permissionsOf(roleCodes: string[]): string[] {
  return roleCodes.flatMap((role) => getMockRolePermissionCodes(role))
}

export async function mockLogin(payload: LoginPayload): Promise<LoginResult> {
  const account = authenticateMockUser(payload.username, payload.password, payload.tenant)
  if (!account) {
    throw new ApiError(t()('login.failed'), { code: 401, status: 401 })
  }
  try {
    const raw = localStorage.getItem('amms-mock-platform')
    const state = raw ? (JSON.parse(raw) as { tenants?: Array<{ code: string; licenseEnd?: string | null }> }) : null
    const tenant = state?.tenants?.find((item) => item.code === account.tenantId)
    if (tenant?.licenseEnd && tenant.licenseEnd < new Date().toISOString().slice(0, 10)) {
      throw new ApiError('Tenant license has expired', { code: 40005, status: 400 })
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
  }
  localStorage.setItem(STORAGE_KEY, account.username)
  localStorage.setItem(TENANT_KEY, account.tenantId)
  return { token: `mock-token-${account.username}-${Date.now()}`, expiresIn: 1800 }
}

function currentAccount() {
  const username = localStorage.getItem(STORAGE_KEY)
  const tenant = localStorage.getItem(TENANT_KEY)
  return username ? findMockUserByUsername(username, tenant) : undefined
}

export async function mockMe(): Promise<CurrentUser> {
  const account = currentAccount()
  if (!account) throw unauthorized()
  return {
    id: `mock-${account.username}`,
    username: account.username,
    nickname: account.nickname,
    tenantId: account.tenantId,
    company: account.tenantId === 'platform'
      ? 'AMMS Platform'
      : 'Macau Skylink International Cargo Airlines',
    roles: [...account.roleCodes],
    roleNames: getMockRoleNames(account.roleCodes),
    permissions: permissionsOf(account.roleCodes),
    locale: 'en-US',
    timezone: 'Asia/Macau',
  }
}

export async function mockRefresh(): Promise<LoginResult> {
  const account = currentAccount()
  if (!account) throw unauthorized()
  return { token: `mock-token-${account.username}-${Date.now()}`, expiresIn: 1800 }
}

export function mockLogout(): void {
  localStorage.removeItem(STORAGE_KEY)
  localStorage.removeItem(TENANT_KEY)
}
