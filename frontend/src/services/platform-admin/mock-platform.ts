// Development-only Platform Console mock. Mirrors backend V11/V12 + /api/v1/platform/**.
// Tenant directory, module licenses and company hierarchy live here; initialization also
// updates menu/page and user mocks so the newly created tenant can sign in with baseline resources.
import { ApiError } from '@/utils/request'
import {
  mockProvisionMenus,
  mockRemoveTenantMenus,
  mockTenantResourceCounts,
} from '@/services/page-config/mock-page-config'
import {
  mockProvisionAdmin,
  mockRemoveTenantUsers,
} from '@/services/user-admin/mock-users'
import type {
  CompanyItem,
  CompanyPayload,
  LicenseStatus,
  ProvisionInitializePayload,
  ProvisioningResult,
  ProvisioningStatus,
  TenantCreatePayload,
  TenantItem,
  TenantModuleLicense,
  TenantModuleLicensePayload,
  TenantUpdatePayload,
} from '@/types/platform'

const STORAGE_KEY = 'amms-mock-platform'
const CODE_PATTERN = /^[a-z][a-z0-9-]{1,63}$/
const COMPANY_CODE_PATTERN = /^[a-z][a-z0-9_-]{1,63}$/
const USERNAME_PATTERN = /^[a-z][a-z0-9_.-]{1,63}$/
const ISOLATION = 'shared_db_tenant_id'
const EXPIRING_DAYS = 30

interface MockTenantState {
  tenants: TenantItem[]
  licenses: Record<string, TenantModuleLicense[]>
  companies: Record<string, CompanyItem[]>
  seq: number
  companySeq: number
}

const BASE_MODULES = [
  { moduleId: 1, moduleCode: 'maintenance', moduleName: 'Maintenance Management' },
  { moduleId: 2, moduleCode: 'mro_release', moduleName: 'MRO & Release Control' },
]

const SEED_TENANTS: TenantItem[] = [
  {
    id: 1, code: 'macau-skylink', name: 'Macau Skylink',
    nameEn: 'Macau Skylink International Cargo Airlines',
    licenseStart: '2026-01-01', licenseEnd: '2030-12-31',
    status: 1, platform: false, userCount: 5, isolation: ISOLATION,
    createdAt: '2026-12-20T08:00:00',
  },
  {
    id: 2, code: 'platform', name: 'AMMS Platform', nameEn: 'AMMS Platform Console',
    licenseStart: '2026-01-01', licenseEnd: '2030-12-31',
    status: 1, platform: true, userCount: 1, isolation: ISOLATION,
    createdAt: '2027-01-02T12:00:00',
  },
]

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function fail(message: string, code: number, status: number): never {
  throw new ApiError(message, { code, status })
}

function today(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function parseDate(value?: string | null): Date | null {
  if (!value) return null
  const parsed = new Date(`${value}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

function licenseStatus(end?: string | null, active = true): LicenseStatus {
  if (!active) return 'inactive'
  const endAt = parseDate(end)
  if (!endAt) return 'unlimited'
  const now = today()
  if (endAt < now) return 'expired'
  if (daysBetween(now, endAt) <= EXPIRING_DAYS) return 'expiring'
  return 'active'
}

function decorateTenant(tenant: TenantItem): TenantItem {
  const end = tenant.licenseEnd ?? null
  return {
    ...tenant,
    isolation: ISOLATION,
    licenseStatus: licenseStatus(end, tenant.status === 1),
    daysRemaining: tenant.status === 1 && end ? daysBetween(today(), parseDate(end)!) : null,
  }
}

function seedLicenses(_tenantCode: string): TenantModuleLicense[] {
  return BASE_MODULES.map((module) => ({
    ...module,
    startsOn: null,
    endsOn: null,
    status: 'inactive',
    licenseStatus: 'inactive',
    daysRemaining: null,
  }))
}

function seedCompanies(tenant: TenantItem): CompanyItem[] {
  return [{
    id: 1, tenantId: tenant.id, parentId: null, code: 'hq',
    name: tenant.name, nameEn: tenant.nameEn, companyType: 'headquarters',
    status: 1, sort: 1, userCount: tenant.userCount,
    createdAt: tenant.createdAt ?? null,
  }]
}

function seed(): MockTenantState {
  const tenants = SEED_TENANTS.map(decorateTenant)
  return {
    tenants,
    licenses: {
      'macau-skylink': BASE_MODULES.map((module) => ({
        ...module, startsOn: '2026-01-01', endsOn: '2030-12-31',
        status: 'active', licenseStatus: 'active',
        daysRemaining: daysBetween(today(), parseDate('2030-12-31')!),
      })),
      platform: [],
    },
    companies: {
      'macau-skylink': seedCompanies(tenants[0]),
      platform: [],
    },
    seq: 2,
    companySeq: 1,
  }
}

function load(): MockTenantState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MockTenantState>
      if (Array.isArray(parsed.tenants) && parsed.tenants.length) {
        const state: MockTenantState = {
          tenants: parsed.tenants.map(decorateTenant),
          licenses: parsed.licenses ?? {},
          companies: parsed.companies ?? {},
          seq: parsed.seq ?? parsed.tenants.length,
          companySeq: parsed.companySeq ?? 1,
        }
        save(state)
        return state
      }
    }
  } catch {
    // fall through to reseed
  }
  const state = seed()
  save(state)
  return state
}

function save(state: MockTenantState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function findTenant(state: MockTenantState, id: number): TenantItem {
  const tenant = state.tenants.find((item) => item.id === id)
  if (!tenant) fail('Tenant not found', 44001, 404)
  return tenant
}

export async function mockTenants(): Promise<TenantItem[]> {
  return clone(load().tenants)
}

export async function mockCreateTenant(payload: TenantCreatePayload): Promise<TenantItem> {
  const state = load()
  const code = payload.code?.trim() ?? ''
  const name = payload.name?.trim() ?? ''
  if (!CODE_PATTERN.test(code) || !name) fail('Invalid tenant code or name', 44006, 400)
  if (payload.licenseStart && payload.licenseEnd && payload.licenseEnd < payload.licenseStart) {
    fail('License end must not precede start', 44006, 400)
  }
  if (state.tenants.some((tenant) => tenant.code === code)) {
    fail('Tenant code already exists', 44002, 409)
  }
  const status = payload.status ?? 1
  if (status !== 0 && status !== 1) fail('Invalid tenant status', 44006, 400)
  const created: TenantItem = decorateTenant({
    id: ++state.seq, code, name, nameEn: payload.nameEn?.trim() || null,
    licenseStart: payload.licenseStart || null, licenseEnd: payload.licenseEnd || null,
    status, platform: false, userCount: 0,
    createdAt: new Date().toISOString().slice(0, 19),
  })
  state.tenants.push(created)
  state.licenses[code] = seedLicenses(code)
  state.companies[code] = []
  save(state)
  return clone(created)
}

export async function mockUpdateTenant(id: number, payload: TenantUpdatePayload): Promise<TenantItem> {
  const state = load()
  const tenant = findTenant(state, id)
  if (tenant.platform) fail('Platform tenant cannot be modified', 44003, 409)
  const name = payload.name?.trim() ?? ''
  if (!name) fail('Invalid tenant name', 44006, 400)
  if (payload.licenseStart && payload.licenseEnd && payload.licenseEnd < payload.licenseStart) {
    fail('License end must not precede start', 44006, 400)
  }
  tenant.name = name
  tenant.nameEn = payload.nameEn?.trim() || null
  tenant.licenseStart = payload.licenseStart || null
  tenant.licenseEnd = payload.licenseEnd || null
  if (payload.status != null) {
    if (payload.status !== 0 && payload.status !== 1) fail('Invalid tenant status', 44006, 400)
    tenant.status = payload.status
  }
  Object.assign(tenant, decorateTenant(tenant))
  save(state)
  return clone(tenant)
}

export async function mockDeleteTenant(id: number): Promise<void> {
  const state = load()
  const tenant = findTenant(state, id)
  if (tenant.platform) fail('Platform tenant cannot be deleted', 44003, 409)
  if (tenant.userCount > 0) fail('Tenant still has users; remove them before deletion', 44004, 409)
  state.tenants = state.tenants.filter((item) => item.id !== id)
  delete state.licenses[tenant.code]
  delete state.companies[tenant.code]
  save(state)
  mockRemoveTenantMenus(tenant.code)
  mockRemoveTenantUsers(tenant.code)
}

export async function mockProvisioningStatus(tenantId: number): Promise<ProvisioningStatus> {
  const state = load()
  const tenant = findTenant(state, tenantId)
  const { menus, pages } = await mockTenantResourceCounts(tenant.code)
  const users = JSON.parse(localStorage.getItem('amms-mock-users') || '[]') as Array<{
    tenantId?: string; username: string; roleCodes?: string[]
  }>
  const tenantUsers = users.filter((user) =>
    (user.tenantId || 'macau-skylink') === tenant.code)
  const admin = tenantUsers.find((user) => user.roleCodes?.includes('admin'))
  return {
    tenantId, tenantCode: tenant.code, tenantName: tenant.name,
    initialized: menus > 0 && admin != null,
    menuCount: menus, pageCount: pages, roleCount: menus > 0 ? 2 : 0,
    userCount: tenantUsers.length, adminUsername: admin?.username ?? null,
  }
}

export async function mockInitialize(payload: ProvisionInitializePayload): Promise<ProvisioningResult> {
  const state = load()
  const tenant = findTenant(state, payload.tenantId)
  if (tenant.platform || tenant.status !== 1) {
    fail('Target tenant cannot be initialized', 44006, 409)
  }
  const username = payload.adminUsername?.trim() ?? ''
  const password = payload.adminPassword ?? ''
  const nickname = payload.adminNickname?.trim() ?? ''
  if (!USERNAME_PATTERN.test(username) || password.length < 6 || !nickname) {
    fail('Invalid initialization parameters', 44006, 400)
  }
  const before = await mockTenantResourceCounts(tenant.code)
  const { menus, pages } = await mockProvisionMenus(tenant.code)
  mockProvisionAdmin(tenant.code, { username, password, nickname })
  if (!state.licenses[tenant.code]) state.licenses[tenant.code] = seedLicenses(tenant.code)
  if (!state.companies[tenant.code]?.length) {
    state.companies[tenant.code] = [{
      id: ++state.companySeq, tenantId: tenant.id, parentId: null, code: 'hq',
      name: tenant.name, nameEn: tenant.nameEn ?? null, companyType: 'headquarters',
      status: 1, sort: 1, userCount: 1, createdAt: new Date().toISOString().slice(0, 19),
    }]
  }
  tenant.userCount = Math.max(1, tenant.userCount)
  save(state)
  return {
    tenantId: tenant.id, tenantCode: tenant.code, initialized: true,
    menusCreated: menus, pagesCreated: pages,
    rolesCreated: before.menus > 0 ? 0 : 2,
    adminCreated: before.menus === 0,
    adminUsername: username,
  }
}

export async function mockLicenses(tenantId: number): Promise<TenantModuleLicense[]> {
  const state = load()
  const tenant = findTenant(state, tenantId)
  return clone(state.licenses[tenant.code] ?? seedLicenses(tenant.code))
}

export async function mockUpdateLicense(
  tenantId: number, moduleId: number, payload: TenantModuleLicensePayload,
): Promise<TenantModuleLicense> {
  const state = load()
  const tenant = findTenant(state, tenantId)
  const list = state.licenses[tenant.code] ?? seedLicenses(tenant.code)
  const item = list.find((entry) => entry.moduleId === moduleId)
  if (!item) fail('Module not found', 44007, 404)
  if (payload.endsOn && payload.endsOn < payload.startsOn) {
    fail('License end must not precede start', 44006, 400)
  }
  item.startsOn = payload.startsOn
  item.endsOn = payload.endsOn ?? null
  item.status = payload.active ? 'active' : 'inactive'
  item.licenseStatus = licenseStatus(item.endsOn, payload.active)
  item.daysRemaining = payload.active && item.endsOn
    ? daysBetween(today(), parseDate(item.endsOn)!) : null
  state.licenses[tenant.code] = list
  save(state)
  return clone(item)
}

export async function mockCompanies(tenantId: number): Promise<CompanyItem[]> {
  const state = load()
  const tenant = findTenant(state, tenantId)
  return clone(state.companies[tenant.code] ?? [])
}

export async function mockCreateCompany(
  tenantId: number, payload: CompanyPayload,
): Promise<CompanyItem> {
  const state = load()
  const tenant = findTenant(state, tenantId)
  const code = payload.code?.trim() ?? ''
  const name = payload.name?.trim() ?? ''
  if (!COMPANY_CODE_PATTERN.test(code) || !name) fail('Invalid company code or name', 44006, 400)
  const list = state.companies[tenant.code] ?? []
  if (list.some((item) => item.code === code)) fail('Company code already exists', 44002, 409)
  if (payload.parentId != null && !list.some((item) => item.id === payload.parentId)) {
    fail('Parent company not found', 44008, 404)
  }
  const status = payload.status ?? 1
  if (status !== 0 && status !== 1) fail('Invalid company status', 44006, 400)
  const created: CompanyItem = {
    id: ++state.companySeq, tenantId, parentId: payload.parentId ?? null,
    code, name, nameEn: payload.nameEn?.trim() || null,
    companyType: payload.companyType, status, sort: payload.sort ?? 0,
    userCount: 0, createdAt: new Date().toISOString().slice(0, 19),
  }
  list.push(created)
  state.companies[tenant.code] = list
  save(state)
  return clone(created)
}

export async function mockUpdateCompany(id: number, payload: CompanyPayload): Promise<CompanyItem> {
  const state = load()
  for (const [code, list] of Object.entries(state.companies)) {
    const item = list.find((company) => company.id === id)
    if (!item) continue
    const nextCode = payload.code?.trim() ?? ''
    if (!COMPANY_CODE_PATTERN.test(nextCode) || !payload.name?.trim()) {
      fail('Invalid company code or name', 44006, 400)
    }
    if (nextCode !== item.code && list.some((company) => company.code === nextCode)) {
      fail('Company code already exists', 44002, 409)
    }
    if (payload.parentId != null) {
      if (payload.parentId === id) fail('A company cannot be its own parent', 44006, 400)
      if (!list.some((company) => company.id === payload.parentId)) {
        fail('Parent company not found', 44008, 404)
      }
    }
    item.parentId = payload.parentId ?? null
    item.code = nextCode
    item.name = payload.name.trim()
    item.nameEn = payload.nameEn?.trim() || null
    item.companyType = payload.companyType
    item.status = payload.status ?? 1
    if (payload.sort != null) item.sort = payload.sort
    void code
    save(state)
    return clone(item)
  }
  fail('Company not found', 44008, 404)
}

export async function mockDeleteCompany(id: number): Promise<void> {
  const state = load()
  for (const [tenantCode, list] of Object.entries(state.companies)) {
    const item = list.find((company) => company.id === id)
    if (!item) continue
    if (list.some((company) => company.parentId === id) || item.userCount > 0) {
      fail('Company still has child companies or users', 44009, 409)
    }
    state.companies[tenantCode] = list.filter((company) => company.id !== id)
    save(state)
    return
  }
  fail('Company not found', 44008, 404)
}
