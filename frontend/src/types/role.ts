/** Role management DTOs matching the backend contract (`/api/v1/system/roles`). */

export interface PermissionItem {
  id: number
  code: string
  name: string
}

export interface RoleItem {
  id: number
  code: string
  name: string
  /** Built-in roles (admin) cannot be modified or deleted */
  builtin: boolean
  userCount: number
  permissionCodes: string[]
}

export interface RoleCreatePayload {
  code: string
  name: string
  permissionCodes: string[]
}

export interface RoleUpdatePayload {
  name: string
  permissionCodes: string[]
}
