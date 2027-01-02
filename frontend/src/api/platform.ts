import { http } from '@/utils/request'
import type {
  CompanyItem,
  CompanyPayload,
  ProvisionInitializePayload,
  ProvisioningResult,
  ProvisioningStatus,
  TenantCreatePayload,
  TenantItem,
  TenantModuleLicense,
  TenantModuleLicensePayload,
  TenantUpdatePayload,
} from '@/types/platform'

export const platformApi = {
  tenants: () => http.get<TenantItem[]>('/platform/tenants'),
  createTenant: (payload: TenantCreatePayload) => http.post<TenantItem>('/platform/tenants', payload),
  updateTenant: (id: number, payload: TenantUpdatePayload) =>
    http.put<TenantItem>(`/platform/tenants/${id}`, payload),
  deleteTenant: (id: number) => http.delete<void>(`/platform/tenants/${id}`),
  provisioningStatus: (tenantId: number) =>
    http.get<ProvisioningStatus>('/platform/provisioning/status', { query: { tenantId } }),
  initialize: (payload: ProvisionInitializePayload) =>
    http.post<ProvisioningResult>('/platform/provisioning/initialize', payload),
  licenses: (tenantId: number) =>
    http.get<TenantModuleLicense[]>(`/platform/tenants/${tenantId}/licenses`),
  updateLicense: (tenantId: number, moduleId: number, payload: TenantModuleLicensePayload) =>
    http.put<TenantModuleLicense>(`/platform/tenants/${tenantId}/licenses/${moduleId}`, payload),
  companies: (tenantId: number) =>
    http.get<CompanyItem[]>(`/platform/tenants/${tenantId}/companies`),
  createCompany: (tenantId: number, payload: CompanyPayload) =>
    http.post<CompanyItem>(`/platform/tenants/${tenantId}/companies`, payload),
  updateCompany: (id: number, payload: CompanyPayload) =>
    http.put<CompanyItem>(`/platform/companies/${id}`, payload),
  deleteCompany: (id: number) => http.delete<void>(`/platform/companies/${id}`),
}
