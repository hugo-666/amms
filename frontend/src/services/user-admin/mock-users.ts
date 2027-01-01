// Development-only user management mock. Loaded lazily only when
// `import.meta.env.DEV && VITE_AUTH_MODE === 'mock'`; production builds never include this module.
// Seed mirrors Flyway V6__system_user.sql (4 accounts + department tree) and persists to localStorage.
import { ApiError } from '@/utils/request'
import { mockListRoles } from '@/services/roles/mock-roles'
import type {
  DepartmentNode,
  SystemUserCreatePayload,
  SystemUserItem,
  SystemUserPage,
  SystemUserQuery,
  SystemUserUpdatePayload,
  UserGender,
} from '@/types/system-user'

const STORAGE_KEY = 'amms-mock-users'
const USERNAME_PATTERN = /^[a-z][a-z0-9_.-]{1,31}$/
const GENDERS: UserGender[] = ['male', 'female', 'unknown']
const PROTECTED_ADMIN = 'admin'

interface StoredUser {
  id: number
  username: string
  /** Mock-only plaintext credential (never returned by list/create/update) */
  password: string
  nickname: string
  gender: UserGender | null
  status: number
  departmentId: number | null
  remark: string | null
  roleCodes: string[]
  createdAt: string
}

/** [id, parentId, name] — mirrors sys_department seed rows */
const DEPARTMENTS: Array<[number, number | null, string]> = [
  [1, null, 'General Management'],
  [2, null, 'Maintenance & Engineering'],
  [6, 2, 'Production Planning & Control'],
  [7, 2, 'Line Maintenance'],
  [8, 2, 'Heavy Maintenance'],
  [9, 2, 'Quality Assurance'],
  [3, null, 'Operations Control'],
  [10, 3, 'Dispatch'],
  [11, 3, 'Ground Operations'],
  [4, null, 'Information Technology'],
  [12, 4, 'IT Operations'],
  [13, 4, 'Application Development'],
  [5, null, 'Safety & Compliance'],
  [14, 5, 'Safety Audit'],
  [15, 5, 'Compliance Monitoring'],
]

const SEED_USERS: StoredUser[] = [
  {
    id: 1, username: 'admin', password: '123456', nickname: 'Administrator',
    gender: 'male', status: 1, departmentId: 1, remark: 'Default administrator',
    roleCodes: ['admin'], createdAt: '2026-12-20T08:00:00',
  },
  {
    id: 2, username: 'vben', password: 'vben123', nickname: 'Engineer',
    gender: 'male', status: 1, departmentId: 6, remark: 'Example engineer account',
    roleCodes: ['engineer'], createdAt: '2026-12-20T08:05:00',
  },
  {
    id: 3, username: 'observer', password: 'observer123', nickname: 'Observer',
    gender: 'female', status: 1, departmentId: 9, remark: 'Read-only observer account',
    roleCodes: ['observer'], createdAt: '2026-12-20T08:10:00',
  },
  {
    id: 4, username: 'itops', password: 'itops123', nickname: 'IT Operations',
    gender: 'male', status: 1, departmentId: 12, remark: 'IT operations account',
    roleCodes: ['it_ops'], createdAt: '2026-12-20T08:15:00',
  },
]

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function fail(message: string, code: number, status: number): never {
  throw new ApiError(message, { code, status })
}

function load(): StoredUser[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed) && parsed.length) return parsed as StoredUser[]
    }
  } catch {
    // Corrupted storage: fall through and reseed.
  }
  const seeded = clone(SEED_USERS)
  save(seeded)
  return seeded
}

function save(users: StoredUser[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users))
}

function departmentName(id: number | null): string | null {
  if (id == null) return null
  return DEPARTMENTS.find(([deptId]) => deptId === id)?.[2] ?? null
}

function departmentExists(id: number): boolean {
  return DEPARTMENTS.some(([deptId]) => deptId === id)
}

function departmentWithDescendants(rootId: number): Set<number> {
  const collected = new Set<number>()
  const queue = [rootId]
  while (queue.length) {
    const current = queue.shift() as number
    if (collected.has(current)) continue
    collected.add(current)
    for (const [id, parentId] of DEPARTMENTS) {
      if (parentId === current && !collected.has(id)) queue.push(id)
    }
  }
  return collected
}

function toItem(user: StoredUser): SystemUserItem {
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    gender: user.gender,
    status: user.status,
    departmentId: user.departmentId,
    departmentName: departmentName(user.departmentId),
    remark: user.remark,
    roleCodes: [...user.roleCodes],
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

export function mockDepartmentTree(): DepartmentNode[] {
  const byParent = new Map<number, DepartmentNode[]>()
  for (const [id, parentId, name] of DEPARTMENTS) {
    const key = parentId ?? 0
    const node: DepartmentNode = { id, parentId, name, children: [] }
    byParent.set(key, [...(byParent.get(key) ?? []), node])
  }
  const attach = (parentId: number): DepartmentNode[] =>
    (byParent.get(parentId) ?? []).map((node) => ({ ...node, children: attach(node.id) }))
  return attach(0)
}

export async function mockUserPage(query: SystemUserQuery): Promise<SystemUserPage> {
  const username = query.username?.trim().toLowerCase() ?? ''
  const remark = query.remark?.trim().toLowerCase() ?? ''
  const deptIds = query.departmentId != null ? departmentWithDescendants(query.departmentId) : null
  const filtered = load()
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
  if (users.some((user) => user.username === username)) {
    fail('Username already exists', 41007, 409)
  }
  const gender = normalizeGender(payload.gender)
  const status = normalizeStatus(payload.status, 1)
  assertDepartment(payload.departmentId)
  const roleCodes = [...new Set(payload.roleCodes ?? [])]
  await assertRoles(roleCodes)
  const created: StoredUser = {
    id: users.reduce((max, user) => Math.max(max, user.id), 0) + 1,
    username,
    password: payload.password,
    nickname,
    gender,
    status,
    departmentId: payload.departmentId,
    remark: payload.remark?.trim() || null,
    roleCodes,
    createdAt: nowLocalIso(),
  }
  save([...users, created])
  return toItem(created)
}

export async function mockUpdateUser(id: number, payload: SystemUserUpdatePayload): Promise<SystemUserItem> {
  const users = load()
  const target = users.find((user) => user.id === id)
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
    gender,
    status,
    departmentId: payload.departmentId,
    remark: payload.remark?.trim() || null,
    roleCodes,
  }
  save(users.map((user) => (user.id === id ? updated : user)))
  return toItem(updated)
}

export async function mockDeleteUser(id: number): Promise<void> {
  const users = load()
  const target = users.find((user) => user.id === id)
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
  password: string
): { username: string; nickname: string; roleCodes: string[] } | undefined {
  const user = load().find((item) => item.username === username)
  if (!user || user.password !== password || user.status !== 1) return undefined
  return { username: user.username, nickname: user.nickname, roleCodes: [...user.roleCodes] }
}

/** Active mock account lookup for /auth/me, refresh and permission resolution. */
export function findMockUserByUsername(
  username: string
): { username: string; nickname: string; roleCodes: string[] } | undefined {
  const user = load().find((item) => item.username === username)
  if (!user || user.status !== 1) return undefined
  return { username: user.username, nickname: user.nickname, roleCodes: [...user.roleCodes] }
}
