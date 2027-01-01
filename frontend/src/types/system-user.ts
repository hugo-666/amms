// Static user management page (/system/user) types — shared by the real API,
// the development mock and the page component.

export type UserGender = 'male' | 'female' | 'unknown'
export type UserType = 'general' | 'auditor' | 'administrator'

export interface SystemUserItem {
  id: number
  username: string
  /** Chinese display name */
  nickname: string
  /** English display name */
  englishName: string | null
  employeeNo: string | null
  userType: UserType
  email: string | null
  phone: string | null
  /** yyyy-MM-dd */
  accountValidUntil: string | null
  /** 1 expired, 0 normal */
  accountExpired: number
  /** 1 locked, 0 normal */
  accountLocked: number
  gender: UserGender | null
  /** 1 enabled, 0 disabled */
  status: number
  departmentId: number | null
  departmentName: string | null
  remark: string | null
  roleCodes: string[]
  updatedBy: string | null
  updatedAt: string | null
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

export interface SystemUserProfileFields {
  nickname: string
  englishName?: string | null
  employeeNo?: string | null
  userType?: UserType
  email?: string | null
  phone?: string | null
  accountValidUntil?: string | null
  accountExpired?: number
  accountLocked?: number
  gender: UserGender | null
  status: number
  departmentId: number | null
  remark: string | null
  roleCodes: string[]
}

export interface SystemUserCreatePayload extends SystemUserProfileFields {
  username: string
  password: string
}

export interface SystemUserUpdatePayload extends SystemUserProfileFields {
  /** Omitted / null keeps the current password */
  password?: string | null
}

export interface DepartmentNode {
  id: number
  parentId: number | null
  name: string
  /** 1 enabled, 0 disabled (optional: the backend user department tree does not return it) */
  status?: number
  children: DepartmentNode[]
}
