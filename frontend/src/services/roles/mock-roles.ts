// Development-only role mock. Loaded lazily only when
// `import.meta.env.DEV && VITE_AUTH_MODE === 'mock'` (see services/roles/index.ts),
// so the role management page works without a local backend. Never in production builds.
// Seed data mirrors the Flyway seeds: V2__auth.sql + V3__system_role.sql + V4__page_schema.sql + V5__module_market.sql.
import { ApiError } from '@/utils/request'
import type { MenuNode } from '@/types/page-config'
import type { PermissionItem, PermissionTreeNode, RoleCreatePayload, RoleItem, RoleUpdatePayload } from '@/types/role'

const STORAGE_KEY = 'amms-mock-roles'
const CODE_PATTERN = /^[a-z][a-z0-9_-]{1,31}$/

/** Global permission catalog (same ids / codes / names as sys_permission). */
export const MOCK_PERMISSIONS: PermissionItem[] = [
  { id: 1, code: 'system:user:list', name: 'System user list' },
  { id: 2, code: 'system:role:list', name: 'System role list' },
  { id: 3, code: 'system:menu:list', name: 'System menu list' },
  { id: 4, code: 'system:department:list', name: 'System department list' },
  { id: 5, code: 'system:company:list', name: 'System company list' },
  { id: 6, code: 'system:dictionary:list', name: 'System dictionary list' },
  { id: 7, code: 'system:workflow:list', name: 'System workflow list' },
  { id: 8, code: 'system:job:list', name: 'System job list' },
  { id: 9, code: 'system:page:list', name: 'System page list' },
  { id: 10, code: 'system:log:login:list', name: 'Login log list' },
  { id: 11, code: 'system:log:operation:list', name: 'Operation log list' },
  { id: 12, code: 'market:moduhub:list', name: 'Module hub list' },
  { id: 13, code: 'market:plughub:list', name: 'Plugin hub list' },
  { id: 14, code: 'system:role:create', name: 'System role create' },
  { id: 15, code: 'system:role:update', name: 'System role update' },
  { id: 16, code: 'system:role:delete', name: 'System role delete' },
  { id: 17, code: 'system:menu:create', name: 'System menu create' },
  { id: 18, code: 'system:menu:update', name: 'System menu update' },
  { id: 19, code: 'system:menu:delete', name: 'System menu delete' },
  { id: 20, code: 'system:page:design', name: 'System page design' },
  { id: 21, code: 'system:page:publish', name: 'System page publish' },
  { id: 22, code: 'widget:preset:manage', name: 'Widget preset manage' },
  { id: 23, code: 'system:data-query:manage', name: 'System data query manage' },
  { id: 24, code: 'market:module:manage', name: 'Market module builder manage' },
  { id: 25, code: 'market:module:subscribe', name: 'Market module subscribe' },
  { id: 26, code: 'maintenance:workorder:list', name: 'Maintenance work order list' },
  { id: 27, code: 'maintenance:approval:list', name: 'Maintenance approval list' },
  { id: 28, code: 'mro:release:list', name: 'MRO release record list' },
  { id: 29, code: 'mro:stock:list', name: 'MRO stock inquiry' },
  { id: 30, code: 'system:user:create', name: 'System user create' },
  { id: 31, code: 'system:user:update', name: 'System user update' },
  { id: 32, code: 'system:user:delete', name: 'System user delete' },
  { id: 33, code: 'system:department:create', name: 'System department create' },
  { id: 34, code: 'system:department:update', name: 'System department update' },
  { id: 35, code: 'system:department:delete', name: 'System department delete' },
  { id: 36, code: 'system:permission:list', name: 'System permission list' },
  // V11 平台管理（Platform Console）权限码，仅平台角色持有
  { id: 37, code: 'platform:tenant:list', name: 'Platform tenant list' },
  { id: 38, code: 'platform:tenant:create', name: 'Platform tenant create' },
  { id: 39, code: 'platform:tenant:update', name: 'Platform tenant update' },
  { id: 40, code: 'platform:tenant:delete', name: 'Platform tenant delete' },
  { id: 41, code: 'platform:provisioning:manage', name: 'Platform provisioning manage' },
  { id: 42, code: 'platform:provisioning:execute', name: 'Platform provisioning execute' },
  // V12 平台许可与公司组织权限码
  { id: 43, code: 'platform:license:list', name: 'Platform license list' },
  { id: 44, code: 'platform:license:manage', name: 'Platform license manage' },
  { id: 45, code: 'platform:company:list', name: 'Platform company list' },
  { id: 46, code: 'platform:company:create', name: 'Platform company create' },
  { id: 47, code: 'platform:company:update', name: 'Platform company update' },
  { id: 48, code: 'platform:company:delete', name: 'Platform company delete' },
]

const PLATFORM_CODES = [
  'platform:tenant:list', 'platform:tenant:create', 'platform:tenant:update',
  'platform:tenant:delete', 'platform:provisioning:manage', 'platform:provisioning:execute',
  'platform:license:list', 'platform:license:manage',
  'platform:company:list', 'platform:company:create',
  'platform:company:update', 'platform:company:delete',
]
const ALL_CODES = MOCK_PERMISSIONS.map((permission) => permission.code)
const TENANT_PERMISSIONS = MOCK_PERMISSIONS.filter((permission) => !PLATFORM_CODES.includes(permission.code))
const PLATFORM_PERMISSIONS = MOCK_PERMISSIONS.filter((permission) => PLATFORM_CODES.includes(permission.code))
const TENANT_CODES = TENANT_PERMISSIONS.map((permission) => permission.code)
const ADMIN_CODES = [
  ...ALL_CODES.slice(0, 16),
  'system:user:create', 'system:user:update', 'system:user:delete',
  'system:department:create', 'system:department:update', 'system:department:delete',
  'system:permission:list',
]
/** Full-access demo role: every tenant permission code (mock-only, platform plane excluded). */
const SUPERADMIN_CODES = [...TENANT_CODES]
/** Platform administrator: only platform console permissions. */
const PLATFORM_ADMIN_CODES = [...PLATFORM_CODES]
const IT_OPS_CODES = [
  'system:user:list', 'system:role:list', 'system:permission:list',
  'system:menu:list', 'system:menu:create', 'system:menu:update', 'system:menu:delete',
  'system:page:list', 'system:page:design', 'system:page:publish',
  'widget:preset:manage', 'system:data-query:manage',
  'market:moduhub:list', 'market:plughub:list',
  'market:module:manage', 'market:module:subscribe',
]

/** Mock account username -> role code (mirrors seed sys_user_role). */
export const MOCK_ACCOUNT_ROLES: Record<string, string> = {
  admin: 'admin',
  vben: 'engineer',
  observer: 'observer',
  itops: 'it_ops',
  superadmin: 'superadmin',
  platform: 'platform_admin',
}

const SEED_ROLES: RoleItem[] = [
  {
    id: 1,
    code: 'admin',
    name: 'Administrator',
    builtin: true,
    userCount: 1,
    permissionCodes: [...ADMIN_CODES],
  },
  {
    id: 2,
    code: 'engineer',
    name: 'Engineer',
    builtin: false,
    userCount: 1,
    permissionCodes: ['system:user:list', 'system:role:list'],
  },
  { id: 3, code: 'observer', name: 'Observer', builtin: false, userCount: 1, permissionCodes: [] },
  {
    id: 4,
    code: 'it_ops',
    name: 'IT Operations',
    builtin: true,
    userCount: 1,
    permissionCodes: [...IT_OPS_CODES],
  },
  {
    id: 5,
    code: 'superadmin',
    name: 'Super Administrator',
    builtin: true,
    userCount: 1,
    permissionCodes: [...SUPERADMIN_CODES],
  },
  {
    id: 6,
    code: 'platform_admin',
    name: 'Platform Administrator',
    builtin: true,
    userCount: 1,
    permissionCodes: [...PLATFORM_ADMIN_CODES],
  },
]

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

/**
 * Reconcile persisted roles with the current seed.
 * Built-in roles are not editable, so their permission codes follow the seed: stored
 * codes are kept only when still known (e.g. permissions granted by a module subscription)
 * and every code present in the seed is merged in, so older localStorage picks up new
 * permission codes added by later releases. Custom roles are only sanitised.
 */
function reconcileRoles(stored: RoleItem[]): RoleItem[] {
  const known = new Set(ALL_CODES)
  const roles = stored.map((role) => ({
    ...role,
    permissionCodes: [...new Set(role.permissionCodes ?? [])].filter((code) => known.has(code)),
  }))
  for (const seedRole of SEED_ROLES) {
    if (!seedRole.builtin) continue
    const existing = roles.find((role) => role.code === seedRole.code)
    if (existing) {
      existing.builtin = true
      existing.permissionCodes = [...new Set([...existing.permissionCodes, ...seedRole.permissionCodes])]
    } else {
      const nextId = roles.reduce((max, role) => Math.max(max, role.id), 0) + 1
      roles.push({ ...seedRole, id: nextId, permissionCodes: [...seedRole.permissionCodes] })
    }
  }
  return roles
}

function fail(message: string, code: number, status: number): ApiError {
  return new ApiError(message, { code, status })
}

function loadRoles(): RoleItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed) && parsed.length) {
        const roles = reconcileRoles(parsed as RoleItem[])
        if (JSON.stringify(roles) !== JSON.stringify(parsed)) saveRoles(roles)
        return roles
      }
    }
  } catch {
    // Corrupted storage: fall through and reseed.
  }
  const seeded = clone(SEED_ROLES)
  saveRoles(seeded)
  return seeded
}

function saveRoles(roles: RoleItem[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(roles))
}

function resolvePermissionCodes(codes: string[]): string[] {
  const distinct = [...new Set(codes.map((code) => code.trim()))]
  const unknown = distinct.find((code) => !ALL_CODES.includes(code))
  if (unknown) throw fail(`Unknown permission code: ${unknown}`, 41005, 400)
  return distinct
}

export async function mockListRoles(): Promise<RoleItem[]> {
  return clone(loadRoles())
}

export async function mockListPermissions(): Promise<PermissionItem[]> {
  const tenant = localStorage.getItem('amms-mock-tenant') || 'macau-skylink'
  return clone(tenant === 'platform' ? PLATFORM_PERMISSIONS : TENANT_PERMISSIONS)
}

export async function mockCreateRole(payload: RoleCreatePayload): Promise<RoleItem> {
  const roles = loadRoles()
  const code = payload.code.trim()
  const name = payload.name.trim()
  if (!CODE_PATTERN.test(code) || !name) throw fail('Invalid role code or name', 400, 400)
  if (roles.some((role) => role.code === code)) {
    throw fail('Role code already exists', 41002, 409)
  }
  const created: RoleItem = {
    id: roles.reduce((max, role) => Math.max(max, role.id), 0) + 1,
    code,
    name,
    builtin: false,
    userCount: 0,
    permissionCodes: resolvePermissionCodes(payload.permissionCodes),
  }
  saveRoles([...roles, created])
  return clone(created)
}

export async function mockUpdateRole(id: number, payload: RoleUpdatePayload): Promise<RoleItem> {
  const roles = loadRoles()
  const target = roles.find((role) => role.id === id)
  if (!target) throw fail('Role not found', 41001, 404)
  if (target.builtin) throw fail('Built-in role cannot be modified', 41004, 409)
  const name = payload.name.trim()
  if (!name) throw fail('Invalid role name', 400, 400)
  const updated: RoleItem = {
    ...target,
    name,
    permissionCodes: resolvePermissionCodes(payload.permissionCodes),
  }
  saveRoles(roles.map((role) => (role.id === id ? updated : role)))
  return clone(updated)
}

export async function mockDeleteRole(id: number): Promise<void> {
  const roles = loadRoles()
  const target = roles.find((role) => role.id === id)
  if (!target) throw fail('Role not found', 41001, 404)
  if (target.builtin) throw fail('Built-in role cannot be deleted', 41004, 409)
  if (target.userCount > 0) throw fail('Role is assigned to users', 41003, 409)
  saveRoles(roles.filter((role) => role.id !== id))
}

/** Live permission codes of a mock role, including built-in admin and it_ops. */
export function getMockRolePermissionCodes(roleCode: string): string[] {
  const role = loadRoles().find((item) => item.code === roleCode)
  return role ? [...role.permissionCodes] : []
}

/** Real role names (code -> name) for the roles granted to a user, mirroring the backend /auth/me contract. */
export function getMockRoleNames(roleCodes: string[]): Record<string, string> {
  const names: Record<string, string> = {}
  for (const role of loadRoles()) {
    if (roleCodes.includes(role.code)) names[role.code] = role.name
  }
  return names
}

/** Grant a component permission to built-in admin / it_ops roles when a module is subscribed. */
export function grantMockPermission(code?: string | null): void {
  if (!code || !ALL_CODES.includes(code)) return
  const roles = loadRoles()
  let changed = false
  for (const role of roles) {
    if ((role.code === 'admin' || role.code === 'it_ops') && !role.permissionCodes.includes(code)) {
      role.permissionCodes.push(code)
      changed = true
    }
  }
  if (changed) saveRoles(roles)
}

/**
 * M/C/F permission resource tree for the role authorization drawer.
 * Mirrors the backend `/system/roles/permission-tree`: derived from the mock menu seed
 * (sys_menu is the single permission source), including hidden F nodes and the
 * reserved directory.
 */
export async function mockPermissionTree(): Promise<PermissionTreeNode[]> {
  const { mockMenuAll } = await import('@/services/page-config/mock-page-config')
  const menus = await mockMenuAll()
  const convert = (menu: MenuNode): PermissionTreeNode => ({
    id: menu.id,
    parentId: menu.parentId,
    menuType: menu.menuType ?? 'C',
    code: menu.code,
    name: menu.name,
    i18nKey: menu.i18nKey ?? null,
    permission: menu.permission ?? null,
    sort: menu.sort,
    builtin: menu.builtin,
    children: (menu.children ?? []).map(convert),
  })
  return menus.map(convert)
}
