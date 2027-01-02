// Platform Console adapter: real backend API by default, lazily loaded localStorage
// mock only in DEV + VITE_AUTH_MODE=mock.
import { platformApi } from '@/api/platform'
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

const useMock = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === 'mock'
const mock = () => import('./mock-platform')

export const platformService = {
  tenants: (): Promise<TenantItem[]> => (useMock ? mock().then((m) => m.mockTenants()) : platformApi.tenants()),
  createTenant: (payload: TenantCreatePayload): Promise<TenantItem> =>
    useMock ? mock().then((m) => m.mockCreateTenant(payload)) : platformApi.createTenant(payload),
  updateTenant: (id: number, payload: TenantUpdatePayload): Promise<TenantItem> =>
    useMock ? mock().then((m) => m.mockUpdateTenant(id, payload)) : platformApi.updateTenant(id, payload),
  deleteTenant: (id: number): Promise<void> =>
    useMock ? mock().then((m) => m.mockDeleteTenant(id)) : platformApi.deleteTenant(id),
  provisioningStatus: (tenantId: number): Promise<ProvisioningStatus> =>
    useMock ? mock().then((m) => m.mockProvisioningStatus(tenantId)) : platformApi.provisioningStatus(tenantId),
  initialize: (payload: ProvisionInitializePayload): Promise<ProvisioningResult> =>
    useMock ? mock().then((m) => m.mockInitialize(payload)) : platformApi.initialize(payload),
  licenses: (tenantId: number): Promise<TenantModuleLicense[]> =>
    useMock ? mock().then((m) => m.mockLicenses(tenantId)) : platformApi.licenses(tenantId),
  updateLicense: (tenantId: number, moduleId: number, payload: TenantModuleLicensePayload): Promise<TenantModuleLicense> =>
    useMock
      ? mock().then((m) => m.mockUpdateLicense(tenantId, moduleId, payload))
      : platformApi.updateLicense(tenantId, moduleId, payload),
  companies: (tenantId: number): Promise<CompanyItem[]> =>
    useMock ? mock().then((m) => m.mockCompanies(tenantId)) : platformApi.companies(tenantId),
  createCompany: (tenantId: number, payload: CompanyPayload): Promise<CompanyItem> =>
    useMock ? mock().then((m) => m.mockCreateCompany(tenantId, payload)) : platformApi.createCompany(tenantId, payload),
  updateCompany: (id: number, payload: CompanyPayload): Promise<CompanyItem> =>
    useMock ? mock().then((m) => m.mockUpdateCompany(id, payload)) : platformApi.updateCompany(id, payload),
  deleteCompany: (id: number): Promise<void> =>
    useMock ? mock().then((m) => m.mockDeleteCompany(id)) : platformApi.deleteCompany(id),
}
