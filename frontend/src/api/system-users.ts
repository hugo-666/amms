import { http } from '@/utils/request'
import type {
  DepartmentNode,
  SystemUserCreatePayload,
  SystemUserItem,
  SystemUserPage,
  SystemUserQuery,
  SystemUserUpdatePayload,
} from '@/types/system-user'

function toParams(query: SystemUserQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    params[key] = value as string | number
  }
  return params
}

export const systemUsersApi = {
  page: (query: SystemUserQuery) => http.get<SystemUserPage>('/system/users', toParams(query)),
  departments: () => http.get<DepartmentNode[]>('/system/users/departments'),
  create: (payload: SystemUserCreatePayload) => http.post<SystemUserItem>('/system/users', payload),
  update: (id: number, payload: SystemUserUpdatePayload) =>
    http.put<SystemUserItem>(`/system/users/${id}`, payload),
  remove: (id: number) => http.delete<void>(`/system/users/${id}`),
}
