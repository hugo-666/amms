// Role adapter used by the role store.
// Default: real API (src/api/roles.ts). In local development VITE_AUTH_MODE=mock
// swaps in a lazily loaded placeholder backed by localStorage so the role page works without a backend.
import { rolesApi } from '@/api/roles'
import type { PermissionItem, PermissionTreeNode, RoleCreatePayload, RoleItem, RoleUpdatePayload } from '@/types/role'

const useMockRoles = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === 'mock'

const mock = () => import('./mock-roles')

export const rolesService = {
  async list(): Promise<RoleItem[]> {
    if (useMockRoles) return (await mock()).mockListRoles()
    return rolesApi.list()
  },
  async permissions(): Promise<PermissionItem[]> {
    if (useMockRoles) return (await mock()).mockListPermissions()
    return rolesApi.permissions()
  },
  async permissionTree(): Promise<PermissionTreeNode[]> {
    if (useMockRoles) return (await mock()).mockPermissionTree()
    return rolesApi.permissionTree()
  },
  async create(payload: RoleCreatePayload): Promise<RoleItem> {
    if (useMockRoles) return (await mock()).mockCreateRole(payload)
    return rolesApi.create(payload)
  },
  async update(id: number, payload: RoleUpdatePayload): Promise<RoleItem> {
    if (useMockRoles) return (await mock()).mockUpdateRole(id, payload)
    return rolesApi.update(id, payload)
  },
  async remove(id: number): Promise<void> {
    if (useMockRoles) return (await mock()).mockDeleteRole(id)
    return rolesApi.remove(id)
  },
}
