/** Auth / current-user DTOs matching the backend contract (`/api/v1/auth/**`). */

export interface CaptchaResponse {
  captchaId: string
  /** Background image (data URL or URL) */
  bg: string
  /** Slider puzzle piece image */
  slider: string
  /** Target Y offset of the slider hole */
  y: number
}

export interface LoginPayload {
  tenant: string
  username: string
  password: string
  captchaId: string
  /** Serialized drag trace (JSON string) matched against the captcha position by the backend */
  captchaToken: string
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
  roles: string[]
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
