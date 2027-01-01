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

/** Node of the M/C/F permission resource tree from `/system/roles/permission-tree`. */
export interface PermissionTreeNode {
  id: number
  parentId: number | null
  menuType: 'M' | 'C' | 'F'
  code: string
  name: string
  i18nKey?: string | null
  /** Permission code carried by C/F nodes (unique source: sys_menu.permission) */
  permission?: string | null
  sort: number
  builtin: boolean
  children?: PermissionTreeNode[] | null
}
