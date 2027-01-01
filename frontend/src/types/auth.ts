/** Auth / current-user DTOs matching the backend contract (`/api/v1/auth/**`). */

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
  /** Effective role set: the active role when narrowed, else all granted roles */
  roles: string[]
  /** Full granted role set; provided by the mock switcher, absent on the real backend */
  grantedRoles?: string[]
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
