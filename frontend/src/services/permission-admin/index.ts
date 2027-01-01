// Read-only permission catalog adapter for the static /system/permission page.
// Permissions are seeded by Flyway migrations; this page lists the catalog and
// shows which roles hold each code. Source: real API in api mode, localStorage mock in dev mock mode.
import { rolesService } from '@/services/roles'
import type { PermissionItem, RoleItem } from '@/types/role'

export const permissionAdminService = {
  listPermissions(): Promise<PermissionItem[]> {
    return rolesService.permissions()
  },
  /** Role list requires system:role:list; callers degrade to an empty list if forbidden. */
  listRoles(): Promise<RoleItem[]> {
    return rolesService.list()
  },
}
