import { http } from '@/utils/request'
import type { PermissionItem, PermissionTreeNode, RoleCreatePayload, RoleItem, RoleUpdatePayload } from '@/types/role'

export const rolesApi = {
  list: () => http.get<RoleItem[]>('/system/roles'),
  permissions: () => http.get<PermissionItem[]>('/system/roles/permissions'),
  permissionTree: () => http.get<PermissionTreeNode[]>('/system/roles/permission-tree'),
  create: (payload: RoleCreatePayload) => http.post<RoleItem>('/system/roles', payload),
  update: (id: number, payload: RoleUpdatePayload) =>
    http.put<RoleItem>(`/system/roles/${id}`, payload),
  remove: (id: number) => http.delete<void>(`/system/roles/${id}`),
}
