// Static user management page (/system/user) types — shared by the real API,
// the development mock and the page component.

export type UserGender = 'male' | 'female' | 'unknown'

export interface SystemUserItem {
  id: number
  username: string
  nickname: string
  gender: UserGender | null
  /** 1 enabled, 0 disabled */
  status: number
  departmentId: number | null
  departmentName: string | null
  remark: string | null
  roleCodes: string[]
  /** ISO local date-time string from the backend (e.g. 2027-01-01T10:00:00) */
  createdAt: string
}

export interface SystemUserPage {
  records: SystemUserItem[]
  total: number
  page: number
  pageSize: number
}

export interface SystemUserQuery {
  page?: number
  pageSize?: number
  username?: string
  userId?: number
  gender?: UserGender
  status?: number
  remark?: string
  /** yyyy-MM-dd */
  createdFrom?: string
  /** yyyy-MM-dd */
  createdTo?: string
  /** Includes every descendant department */
  departmentId?: number
}

export interface SystemUserCreatePayload {
  username: string
  nickname: string
  password: string
  gender: UserGender | null
  status: number
  departmentId: number | null
  remark: string | null
  roleCodes: string[]
}

export interface SystemUserUpdatePayload {
  nickname: string
  /** Omitted / null keeps the current password */
  password?: string | null
  gender: UserGender | null
  status: number
  departmentId: number | null
  remark: string | null
  roleCodes: string[]
}

export interface DepartmentNode {
  id: number
  parentId: number | null
  name: string
  /** 1 enabled, 0 disabled (optional: the backend user department tree does not return it) */
  status?: number
  children: DepartmentNode[]
}
