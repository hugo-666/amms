// User management adapter used by the static /system/user page.
// Default: real API (src/api/system-users.ts). In local development VITE_AUTH_MODE=mock
// swaps in a lazily loaded placeholder backed by localStorage so the page works without a backend.
import { systemUsersApi } from '@/api/system-users'
import type {
  DepartmentNode,
  SystemUserCreatePayload,
  SystemUserItem,
  SystemUserPage,
  SystemUserQuery,
  SystemUserUpdatePayload,
} from '@/types/system-user'

const useMockUsers = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === 'mock'

const mock = () => import('./mock-users')

export const systemUsersService = {
  async page(query: SystemUserQuery): Promise<SystemUserPage> {
    if (useMockUsers) return (await mock()).mockUserPage(query)
    return systemUsersApi.page(query)
  },
  async departments(): Promise<DepartmentNode[]> {
    if (useMockUsers) return (await mock()).mockDepartmentTree()
    return systemUsersApi.departments()
  },
  async create(payload: SystemUserCreatePayload): Promise<SystemUserItem> {
    if (useMockUsers) return (await mock()).mockCreateUser(payload)
    return systemUsersApi.create(payload)
  },
  async update(id: number, payload: SystemUserUpdatePayload): Promise<SystemUserItem> {
    if (useMockUsers) return (await mock()).mockUpdateUser(id, payload)
    return systemUsersApi.update(id, payload)
  },
  async remove(id: number): Promise<void> {
    if (useMockUsers) return (await mock()).mockDeleteUser(id)
    return systemUsersApi.remove(id)
  },
}
