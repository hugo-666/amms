/** Platform Console DTOs matching `/api/v1/platform/**`. */

export type LicenseStatus = 'active' | 'expiring' | 'expired' | 'unlimited' | 'inactive'

export interface TenantItem {
  id: number
  code: string
  name: string
  nameEn?: string | null
  licenseStart?: string | null
  licenseEnd?: string | null
  licenseStatus?: LicenseStatus
  daysRemaining?: number | null
  isolation?: string
  status: number
  platform: boolean
  userCount: number
  createdAt?: string | null
}

export interface TenantCreatePayload {
  code: string
  name: string
  nameEn?: string | null
  licenseStart?: string | null
  licenseEnd?: string | null
  status?: number
}

export interface TenantUpdatePayload {
  name: string
  nameEn?: string | null
  licenseStart?: string | null
  licenseEnd?: string | null
  status?: number
}

export interface TenantModuleLicense {
  moduleId: number
  moduleCode: string
  moduleName: string
  startsOn?: string | null
  endsOn?: string | null
  status: string
  licenseStatus: LicenseStatus
  daysRemaining?: number | null
}

export interface TenantModuleLicensePayload {
  startsOn: string
  endsOn?: string | null
  active: boolean
}

export interface CompanyItem {
  id: number
  tenantId: number
  parentId?: number | null
  code: string
  name: string
  nameEn?: string | null
  companyType: 'headquarters' | 'subsidiary' | 'branch'
  status: number
  sort: number
  userCount: number
  createdAt?: string | null
}

export interface CompanyPayload {
  parentId?: number | null
  code: string
  name: string
  nameEn?: string | null
  companyType: 'headquarters' | 'subsidiary' | 'branch'
  status?: number
  sort?: number
}

export interface ProvisioningStatus {
  tenantId: number
  tenantCode: string
  tenantName: string
  initialized: boolean
  menuCount: number
  pageCount: number
  roleCount: number
  userCount: number
  adminUsername?: string | null
}

export interface ProvisionInitializePayload {
  tenantId: number
  adminUsername: string
  adminPassword: string
  adminNickname: string
}

export interface ProvisioningResult {
  tenantId: number
  tenantCode: string
  initialized: boolean
  menusCreated: number
  pagesCreated: number
  rolesCreated: number
  adminCreated: boolean
  adminUsername: string
}
