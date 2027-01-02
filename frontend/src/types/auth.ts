/** Auth / current-user DTOs matching the backend contract (`/api/v1/auth/**`). */

export interface PublicTenant {
  code: string
  name: string
  nameEn?: string | null
}

export interface LoginPayload {
  tenant: string
  username: string
  password: string
}

export interface LoginResult {
  token: string
  expiresIn?: number
}

export interface CurrentUser {
  id: string
  username: string
  nickname: string
  tenantId: string
  company: string
  /** Role codes granted to the signed-in account */
  roles: string[]
  /** Role code -> role name, so the role switcher shows the real role names */
  roleNames?: Record<string, string>
  permissions: string[]
  locale: string
  timezone: string
}

export interface UserRoleSummary {
  key: string
  label: string
  active?: boolean
}

export interface ActiveRoleResult {
  role: string
  /** Present when the backend re-issues the token for the new role context */
  token?: string
  permissions?: string[]
}
