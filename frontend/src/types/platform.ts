/** Platform Console DTOs matching `/api/v1/platform/**`. */

export interface TenantItem {
  id: number
  code: string
  name: string
  status: number
  platform: boolean
  userCount: number
  createdAt?: string | null
}

export interface TenantCreatePayload {
  code: string
  name: string
  status?: number
}

export interface TenantUpdatePayload {
  name: string
  status?: number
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
