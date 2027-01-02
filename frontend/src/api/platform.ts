import { http } from '@/utils/request'
import type {
  ProvisionInitializePayload,
  ProvisioningResult,
  ProvisioningStatus,
  TenantCreatePayload,
  TenantItem,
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
}
