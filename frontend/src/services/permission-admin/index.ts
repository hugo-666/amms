// Read-only permission catalog adapter for the static /system/permission page.
// Since V10 the catalog lives in sys_menu as an M/C/F resource tree; this page
// renders the tree and shows which roles hold each permission code.
// Source: real API in api mode, localStorage mock in dev mock mode.
import { rolesService } from '@/services/roles'
import type { PermissionTreeNode, RoleItem } from '@/types/role'

export const permissionAdminService = {
  /** Full M/C/F permission resource tree (directories -> menus -> buttons). */
  permissionTree(): Promise<PermissionTreeNode[]> {
    return rolesService.permissionTree()
  },
  /** Role list requires system:role:list; callers degrade to an empty list if forbidden. */
  listRoles(): Promise<RoleItem[]> {
    return rolesService.list()
  },
}
