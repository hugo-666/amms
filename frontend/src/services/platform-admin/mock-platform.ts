// Development-only Platform Console mock. Mirrors backend V11 + /api/v1/platform/**.
// Tenant directory lives here; initialization also updates menu/page and user mocks
// so the newly created tenant can sign in with its own baseline resources.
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
  ProvisionInitializePayload,
  ProvisioningResult,
  ProvisioningStatus,
  TenantCreatePayload,
  TenantItem,
  TenantUpdatePayload,
} from '@/types/platform'

const STORAGE_KEY = 'amms-mock-platform'
const CODE_PATTERN = /^[a-z][a-z0-9-]{1,63}$/
const USERNAME_PATTERN = /^[a-z][a-z0-9_.-]{1,63}$/

interface MockTenantState {
  tenants: TenantItem[]
  seq: number
}

const SEED_TENANTS: TenantItem[] = [
  {
    id: 1, code: 'macau-skylink', name: 'Macau Skylink International Cargo Airlines',
    status: 1, platform: false, userCount: 5, createdAt: '2026-12-20T08:00:00',
  },
  {
    id: 2, code: 'platform', name: 'AMMS Platform',
    status: 1, platform: true, userCount: 1, createdAt: '2027-01-02T12:00:00',
  },
]

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function fail(message: string, code: number, status: number): never {
  throw new ApiError(message, { code, status })
}

function load(): MockTenantState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as MockTenantState
      if (Array.isArray(parsed.tenants) && parsed.tenants.length) return parsed
    }
  } catch {
    // fall through to reseed
  }
  const state: MockTenantState = { tenants: clone(SEED_TENANTS), seq: 2 }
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
  if (state.tenants.some((tenant) => tenant.code === code)) {
    fail('Tenant code already exists', 44002, 409)
  }
  const status = payload.status ?? 1
  if (status !== 0 && status !== 1) fail('Invalid tenant status', 44006, 400)
  const created: TenantItem = {
    id: ++state.seq, code, name, status, platform: false, userCount: 0,
    createdAt: new Date().toISOString().slice(0, 19),
  }
  state.tenants.push(created)
  save(state)
  return clone(created)
}

export async function mockUpdateTenant(id: number, payload: TenantUpdatePayload): Promise<TenantItem> {
  const state = load()
  const tenant = findTenant(state, id)
  if (tenant.platform) fail('Platform tenant cannot be modified', 44003, 409)
  const name = payload.name?.trim() ?? ''
  if (!name) fail('Invalid tenant name', 44006, 400)
  tenant.name = name
  if (payload.status != null) {
    if (payload.status !== 0 && payload.status !== 1) fail('Invalid tenant status', 44006, 400)
    tenant.status = payload.status
  }
  save(state)
  return clone(tenant)
}

export async function mockDeleteTenant(id: number): Promise<void> {
  const state = load()
  const tenant = findTenant(state, id)
  if (tenant.platform) fail('Platform tenant cannot be deleted', 44003, 409)
  if (tenant.userCount > 0) fail('Tenant still has users; remove them before deletion', 44004, 409)
  state.tenants = state.tenants.filter((item) => item.id !== id)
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
