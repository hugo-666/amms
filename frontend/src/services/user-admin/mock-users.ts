// Development-only user management mock. Loaded lazily only when
// `import.meta.env.DEV && VITE_AUTH_MODE === 'mock'`; production builds never include this module.
// Seed mirrors Flyway V6__system_user.sql + V9__system_user_profile.sql and persists to localStorage.
import { ApiError } from '@/utils/request'
import { mockListRoles } from '@/services/roles/mock-roles'
import {
  mockDepartmentExists,
  mockDepartmentName,
  mockDepartmentTree,
  mockDepartmentWithDescendants,
} from '@/services/department-admin/mock-departments'
import type {
  SystemUserCreatePayload,
  SystemUserItem,
  SystemUserPage,
  SystemUserQuery,
  SystemUserUpdatePayload,
  UserGender,
  UserType,
} from '@/types/system-user'

export { mockDepartmentTree }

const STORAGE_KEY = 'amms-mock-users'
/** Bumped whenever a new built-in mock account joins SEED_USERS. */
const SEED_VERSION_KEY = 'amms-mock-users-seed'
const SEED_VERSION = 3
const USERNAME_PATTERN = /^[a-z][a-z0-9_.-]{1,31}$/
const GENDERS: UserGender[] = ['male', 'female', 'unknown']
const USER_TYPES: UserType[] = ['general', 'auditor', 'administrator']
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const PROTECTED_ADMIN = 'admin'

interface StoredUser {
  /** Tenant code this account belongs to (mock-only partition key) */
  tenantId?: string
  id: number
  username: string
  /** Mock-only plaintext credential (never returned by list/create/update) */
  password: string
  nickname: string
  englishName: string | null
  employeeNo: string | null
  userType: UserType
  email: string | null
  phone: string | null
  accountValidUntil: string | null
  accountExpired: number
  accountLocked: number
  gender: UserGender | null
  status: number
  departmentId: number | null
  remark: string | null
  roleCodes: string[]
  updatedBy: string | null
  updatedAt: string | null
  createdAt: string
}

const SEED_USERS: StoredUser[] = [
  {
    id: 1, username: 'admin', password: '123456', nickname: '系统管理员', englishName: 'Administrator',
    employeeNo: 'S0001', userType: 'administrator', email: 'admin@macauskylink.com', phone: '+853 2888 0001',
    accountValidUntil: null, accountExpired: 0, accountLocked: 0,
    gender: 'male', status: 1, departmentId: 1, remark: 'Default administrator',
    roleCodes: ['admin'], updatedBy: 'system', updatedAt: '2026-12-20T08:00:00', createdAt: '2026-12-20T08:00:00',
  },
  {
    id: 2, username: 'vben', password: 'vben123', nickname: '审核员', englishName: 'Auditor',
    employeeNo: 'S0002', userType: 'auditor', email: 'auditor@macauskylink.com', phone: '+853 2888 0002',
    accountValidUntil: null, accountExpired: 0, accountLocked: 0,
    gender: 'male', status: 1, departmentId: 6, remark: 'Example engineer account',
    roleCodes: ['engineer'], updatedBy: 'system', updatedAt: '2026-12-20T08:05:00', createdAt: '2026-12-20T08:05:00',
  },
  {
    id: 3, username: 'observer', password: 'observer123', nickname: '观察员', englishName: 'Observer',
    employeeNo: 'S0003', userType: 'general', email: 'observer@macauskylink.com', phone: '+853 2888 0003',
    accountValidUntil: null, accountExpired: 0, accountLocked: 0,
    gender: 'female', status: 1, departmentId: 9, remark: 'Read-only observer account',
    roleCodes: ['observer'], updatedBy: 'system', updatedAt: '2026-12-20T08:10:00', createdAt: '2026-12-20T08:10:00',
  },
  {
    id: 4, username: 'itops', password: 'itops123', nickname: '运维管理员', englishName: 'IT Operations',
    employeeNo: 'S0004', userType: 'administrator', email: 'itops@macauskylink.com', phone: '+853 2888 0004',
    accountValidUntil: null, accountExpired: 0, accountLocked: 0,
    gender: 'male', status: 1, departmentId: 12, remark: 'IT operations account',
    roleCodes: ['it_ops'], updatedBy: 'system', updatedAt: '2026-12-20T08:15:00', createdAt: '2026-12-20T08:15:00',
  },
  {
    id: 5, username: 'superadmin', password: 'super123', nickname: '全功能管理员', englishName: 'Super Administrator',
    employeeNo: 'S0005', userType: 'administrator', email: 'superadmin@macauskylink.com', phone: '+853 2888 0005',
    accountValidUntil: null, accountExpired: 0, accountLocked: 0,
    gender: 'male', status: 1, departmentId: 1, remark: 'Full-access demo account',
    roleCodes: ['superadmin'], updatedBy: 'system', updatedAt: '2026-12-20T08:20:00', createdAt: '2026-12-20T08:20:00',
  },
  {
    tenantId: 'platform',
    id: 6, username: 'platform', password: 'platform123', nickname: '平台管理员', englishName: 'Platform Administrator',
    employeeNo: 'P0001', userType: 'administrator', email: 'platform@macauskylink.com', phone: '+853 2888 0000',
    accountValidUntil: null, accountExpired: 0, accountLocked: 0,
    gender: 'male', status: 1, departmentId: null, remark: 'Platform console account',
    roleCodes: ['platform_admin'], updatedBy: 'system', updatedAt: '2027-01-02T12:00:00', createdAt: '2027-01-02T12:00:00',
  },
]

/** Nicknames used by pre-V9 seed rows; migrated to the bilingual seed on first load. */
const LEGACY_SEED_NICKNAMES: Record<string, string> = {
  admin: 'Administrator',
  vben: 'Engineer',
  observer: 'Observer',
  itops: 'IT Operations',
  superadmin: 'Super Administrator',
  platform: 'Platform Administrator',
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function fail(message: string, code: number, status: number): never {
  throw new ApiError(message, { code, status })
}

function save(users: StoredUser[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users))
}

/** Backfill profile fields introduced in V9 for users stored by older builds. */
function migrate(users: StoredUser[]): StoredUser[] {
  let changed = false
  const migrated = users.map((user) => {
    const source = user as Partial<StoredUser> & StoredUser
    const seed = SEED_USERS.find((item) => item.username === user.username)
    const next: StoredUser = { ...source }
    if (source.englishName === undefined) {
      next.englishName = seed ? seed.englishName : user.nickname
      changed = true
    }
    if (seed && user.nickname === LEGACY_SEED_NICKNAMES[user.username] && seed.nickname !== user.nickname) {
      next.nickname = seed.nickname
      changed = true
    }
    if (source.employeeNo === undefined) {
      next.employeeNo = seed ? seed.employeeNo : null
      changed = true
    }
    if (source.userType === undefined) {
      next.userType = seed ? seed.userType : 'general'
      changed = true
    }
    if (source.email === undefined) {
      next.email = seed ? seed.email : null
      changed = true
    }
    if (source.phone === undefined) {
      next.phone = seed ? seed.phone : null
      changed = true
    }
    if (source.accountValidUntil === undefined) {
      next.accountValidUntil = seed ? seed.accountValidUntil : null
      changed = true
    }
    if (source.accountExpired === undefined) {
      next.accountExpired = 0
      changed = true
    }
    if (source.accountLocked === undefined) {
      next.accountLocked = 0
      changed = true
    }
    if (source.updatedBy === undefined) {
      next.updatedBy = seed ? seed.updatedBy : 'system'
      changed = true
    }
    if (source.updatedAt === undefined) {
      next.updatedAt = user.createdAt
      changed = true
    }
    return next
  })
  if (changed) save(migrated)
  return migrated
}

/**
 * Add built-in accounts introduced after the stored seed was written.
 * Runs once per seed version so accounts deleted through the UI are not resurrected.
 */
function mergeNewSeedUsers(users: StoredUser[]): StoredUser[] {
  if (Number(localStorage.getItem(SEED_VERSION_KEY) || 0) >= SEED_VERSION) return users
  let changed = false
  for (const seed of SEED_USERS) {
    if (users.some((user) => user.username === seed.username)) continue
    const nextId = users.reduce((max, user) => Math.max(max, user.id), 0) + 1
    users.push({ ...clone(seed), id: nextId })
    changed = true
  }
  localStorage.setItem(SEED_VERSION_KEY, String(SEED_VERSION))
  if (changed) save(users)
  return users
}

function load(): StoredUser[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed) && parsed.length) {
        return mergeNewSeedUsers(migrate(parsed as StoredUser[]))
      }
    }
  } catch {
    // Corrupted storage: fall through and reseed.
  }
  const seeded = clone(SEED_USERS)
  save(seeded)
  localStorage.setItem(SEED_VERSION_KEY, String(SEED_VERSION))
  return seeded
}

const departmentName = mockDepartmentName
const departmentExists = mockDepartmentExists
const departmentWithDescendants = mockDepartmentWithDescendants

function toItem(user: StoredUser): SystemUserItem {
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    englishName: user.englishName,
    employeeNo: user.employeeNo,
    userType: user.userType,
    email: user.email,
    phone: user.phone,
    accountValidUntil: user.accountValidUntil,
    accountExpired: user.accountExpired,
    accountLocked: user.accountLocked,
    gender: user.gender,
    status: user.status,
    departmentId: user.departmentId,
    departmentName: departmentName(user.departmentId),
    remark: user.remark,
    roleCodes: [...user.roleCodes],
    updatedBy: user.updatedBy,
    updatedAt: user.updatedAt,
    createdAt: user.createdAt,
  }
}

function nowLocalIso(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

function normalizeGender(value: string | null | undefined): UserGender | null {
  if (!value) return null
  if (!GENDERS.includes(value as UserGender)) fail('Invalid gender', 400, 400)
  return value as UserGender
}

function normalizeStatus(value: number | null | undefined, fallback: number): number {
  const status = value == null ? fallback : value
  if (status !== 0 && status !== 1) fail('Invalid status', 400, 400)
  return status
}

function normalizeUserType(value: string | undefined, fallback: UserType): UserType {
  if (!value) return fallback
  if (!USER_TYPES.includes(value as UserType)) fail('Invalid userType', 400, 400)
  return value as UserType
}

function normalizeEmail(value: string | null | undefined): string | null {
  const trimmed = value?.trim() || null
  if (trimmed && !EMAIL_PATTERN.test(trimmed)) fail('Invalid email', 400, 400)
  return trimmed
}

function normalizeFlag(value: number | undefined, fallback: number): number {
  const flag = value == null ? fallback : value
  if (flag !== 0 && flag !== 1) fail('Invalid flag', 400, 400)
  return flag
}

function assertDepartment(id: number | null): void {
  if (id != null && !departmentExists(id)) fail('Department not found', 41009, 400)
}

async function assertRoles(codes: string[]): Promise<void> {
  if (!codes.length) return
  const roles = await mockListRoles()
  const known = new Set(roles.map((role) => role.code))
  const unknown = codes.find((code) => !known.has(code))
  if (unknown) fail(`Unknown role code: ${unknown}`, 41010, 400)
}

function currentMockUsername(): string | null {
  try {
    return localStorage.getItem('amms-mock-user')
  } catch {
    return null
  }
}

/** Active tenant plane for user-directory operations (mirrors JWT tenant scope). */
function activeUserTenant(): string {
  try {
    const explicit = localStorage.getItem('amms-mock-tenant')
    if (explicit) return explicit
  } catch {
    // fall through to account lookup
  }
  const username = currentMockUsername()
  if (!username) return 'macau-skylink'
  try {
    const raw = localStorage.getItem('amms-mock-users')
    const users = raw ? (JSON.parse(raw) as StoredUser[]) : []
    const account = users.find((user) => user.username === username)
    return account ? scopeOf(account) : 'macau-skylink'
  } catch {
    return 'macau-skylink'
  }
}

export async function mockUserPage(query: SystemUserQuery): Promise<SystemUserPage> {
  const username = query.username?.trim().toLowerCase() ?? ''
  const remark = query.remark?.trim().toLowerCase() ?? ''
  const deptIds = query.departmentId != null ? departmentWithDescendants(query.departmentId) : null
  const tenant = activeUserTenant()
  const filtered = load()
    .filter((user) => scopeOf(user) === tenant)
    .filter((user) => {
      if (username && !user.username.toLowerCase().includes(username)) return false
      if (query.userId != null && user.id !== query.userId) return false
      if (query.gender && user.gender !== query.gender) return false
      if (query.status != null && user.status !== query.status) return false
      if (remark && !(user.remark ?? '').toLowerCase().includes(remark)) return false
      const createdDate = user.createdAt.slice(0, 10)
      if (query.createdFrom && createdDate < query.createdFrom) return false
      if (query.createdTo && createdDate > query.createdTo) return false
      if (deptIds && !deptIds.has(user.departmentId ?? -1)) return false
      return true
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
  const page = Math.max(1, query.page ?? 1)
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20))
  const start = (page - 1) * pageSize
  return {
    records: filtered.slice(start, start + pageSize).map(toItem),
    total: filtered.length,
    page,
    pageSize,
  }
}

export async function mockCreateUser(payload: SystemUserCreatePayload): Promise<SystemUserItem> {
  const users = load()
  const username = payload.username.trim()
  const nickname = payload.nickname.trim()
  if (!USERNAME_PATTERN.test(username) || !nickname) fail('Invalid username or nickname', 400, 400)
  if (!payload.password || payload.password.length < 6) fail('Password must be 6-64 characters', 400, 400)
  const tenant = activeUserTenant()
  if (users.some((user) => scopeOf(user) === tenant && user.username === username)) {
    fail('Username already exists', 41007, 409)
  }
  const gender = normalizeGender(payload.gender)
  const status = normalizeStatus(payload.status, 1)
  assertDepartment(payload.departmentId)
  const roleCodes = [...new Set(payload.roleCodes ?? [])]
  await assertRoles(roleCodes)
  const now = nowLocalIso()
  const created: StoredUser = {
    tenantId: tenant,
    id: users.reduce((max, user) => Math.max(max, user.id), 0) + 1,
    username,
    password: payload.password,
    nickname,
    englishName: payload.englishName?.trim() || null,
    employeeNo: payload.employeeNo?.trim() || null,
    userType: normalizeUserType(payload.userType, 'general'),
    email: normalizeEmail(payload.email),
    phone: payload.phone?.trim() || null,
    accountValidUntil: payload.accountValidUntil || null,
    accountExpired: normalizeFlag(payload.accountExpired, 0),
    accountLocked: normalizeFlag(payload.accountLocked, 0),
    gender,
    status,
    departmentId: payload.departmentId,
    remark: payload.remark?.trim() || null,
    roleCodes,
    updatedBy: currentMockUsername() ?? 'system',
    updatedAt: now,
    createdAt: now,
  }
  save([...users, created])
  return toItem(created)
}

export async function mockUpdateUser(id: number, payload: SystemUserUpdatePayload): Promise<SystemUserItem> {
  const users = load()
  const tenant = activeUserTenant()
  const target = users.find((user) => user.id === id && scopeOf(user) === tenant)
  if (!target) fail('User not found', 41006, 404)
  const nickname = payload.nickname.trim()
  if (!nickname) fail('Invalid nickname', 400, 400)
  const password = payload.password?.trim() || null
  if (password && (password.length < 6 || password.length > 64)) {
    fail('Password must be 6-64 characters', 400, 400)
  }
  const status = normalizeStatus(payload.status, target.status)
  const isSelf = target.username === currentMockUsername()
  const isProtectedAdmin = target.username === PROTECTED_ADMIN
  if (status === 0 && (isSelf || isProtectedAdmin)) {
    fail('Built-in administrator or current account cannot be disabled', 41008, 409)
  }
  const gender = normalizeGender(payload.gender)
  assertDepartment(payload.departmentId)
  const roleCodes = [...new Set(payload.roleCodes ?? target.roleCodes)]
  if (isProtectedAdmin && !roleCodes.includes('admin')) {
    fail('Built-in administrator must keep the admin role', 41008, 409)
  }
  await assertRoles(roleCodes)
  const updated: StoredUser = {
    ...target,
    nickname,
    password: password ?? target.password,
    englishName: payload.englishName?.trim() || null,
    employeeNo: payload.employeeNo?.trim() || null,
    userType: normalizeUserType(payload.userType, target.userType),
    email: normalizeEmail(payload.email),
    phone: payload.phone?.trim() || null,
    accountValidUntil: payload.accountValidUntil || null,
    accountExpired: normalizeFlag(payload.accountExpired, target.accountExpired),
    accountLocked: normalizeFlag(payload.accountLocked, target.accountLocked),
    gender,
    status,
    departmentId: payload.departmentId,
    remark: payload.remark?.trim() || null,
    roleCodes,
    updatedBy: currentMockUsername() ?? 'system',
    updatedAt: nowLocalIso(),
  }
  save(users.map((user) => (user.id === id ? updated : user)))
  return toItem(updated)
}

export async function mockDeleteUser(id: number): Promise<void> {
  const users = load()
  const tenant = activeUserTenant()
  const target = users.find((user) => user.id === id && scopeOf(user) === tenant)
  if (!target) fail('User not found', 41006, 404)
  if (target.username === currentMockUsername()) {
    fail('Cannot delete current account', 41008, 409)
  }
  if (target.username === PROTECTED_ADMIN) {
    fail('Built-in administrator cannot be deleted', 41008, 409)
  }
  save(users.filter((user) => user.id !== id))
}

/** Credential check for the mock login flow; disabled accounts cannot sign in. */
export function authenticateMockUser(
  username: string,
  password: string,
  tenant?: string
): { username: string; nickname: string; roleCodes: string[]; tenantId: string } | undefined {
  const user = load().find((item) => item.username === username
    && (tenant == null || scopeOf(item) === tenant))
  if (!user || user.password !== password || user.status !== 1) return undefined
  return toAuthAccount(user)
}

/** Active mock account lookup for /auth/me, refresh and permission resolution. */
export function findMockUserByUsername(
  username: string,
  tenant?: string | null
): { username: string; nickname: string; roleCodes: string[]; tenantId: string } | undefined {
  const user = load().find((item) => item.username === username
    && (!tenant || scopeOf(item) === tenant))
  if (!user || user.status !== 1) return undefined
  return toAuthAccount(user)
}

/** Store a tenant administrator account created by platform initialization. */
export function mockProvisionAdmin(tenantId: string, payload: {
  username: string; password: string; nickname: string
}): void {
  const users = load()
  const username = payload.username.trim()
  const existing = users.find((item) => item.tenantId === tenantId && item.username === username)
  const now = nowLocalIso()
  if (existing) {
    existing.password = payload.password
    existing.nickname = payload.nickname
    existing.status = 1
    existing.roleCodes = ['admin']
    existing.updatedAt = now
  } else {
    const id = users.reduce((max, user) => Math.max(max, user.id), 0) + 1
    users.push({
      tenantId, id, username, password: payload.password, nickname: payload.nickname,
      englishName: null, employeeNo: null, userType: 'administrator', email: null, phone: null,
      accountValidUntil: null, accountExpired: 0, accountLocked: 0,
      gender: null, status: 1, departmentId: null, remark: 'Initialized by platform console',
      roleCodes: ['admin'], updatedBy: 'platform', updatedAt: now, createdAt: now,
    })
  }
  save(users)
}

/** Remove all accounts of a tenant when it is deleted from the platform console. */
export function mockRemoveTenantUsers(tenantId: string): void {
  save(load().filter((user) => scopeOf(user) !== tenantId))
}

export function scopeOf(user: StoredUser): string {
  return user.tenantId || (user.roleCodes.includes('platform_admin') ? 'platform' : 'macau-skylink')
}

function toAuthAccount(user: StoredUser) {
  return {
    username: user.username,
    nickname: user.nickname,
    roleCodes: [...user.roleCodes],
    tenantId: scopeOf(user),
  }
}
