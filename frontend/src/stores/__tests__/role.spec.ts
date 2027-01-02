import { describe, it, expect, beforeEach, vi } from 'vitest'
import { nextTick } from 'vue'
import { setActivePinia, createPinia } from 'pinia'
import { useRoleStore } from '../role'
import { SETTING_KEYS } from '@/services/settings'
import { usePermissionStore } from '../permission'
import { useUserStore } from '../user'
import type { CurrentUser } from '@/types/auth'
import type { PermissionItem, RoleItem } from '@/types/role'

const rolesApiMock = vi.hoisted(() => ({
  list: vi.fn(),
  permissions: vi.fn(),
  permissionTree: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('@/services/roles', () => ({ rolesService: rolesApiMock }))

const ADMIN_ROLE: RoleItem = {
  id: 1,
  code: 'admin',
  name: 'Administrator',
  builtin: true,
  userCount: 1,
  permissionCodes: ['system:role:list', 'system:role:create', 'system:role:update', 'system:role:delete'],
}

const ENGINEER_ROLE: RoleItem = {
  id: 2,
  code: 'engineer',
  name: 'Engineer',
  builtin: false,
  userCount: 1,
  permissionCodes: ['system:user:list', 'system:role:list'],
}

const CATALOG: PermissionItem[] = [
  { id: 1, code: 'system:user:list', name: 'System user list' },
  { id: 2, code: 'system:role:list', name: 'System role list' },
  { id: 3, code: 'system:role:create', name: 'System role create' },
  { id: 4, code: 'system:role:update', name: 'System role update' },
  { id: 5, code: 'system:role:delete', name: 'System role delete' },
]

const PROFILE: CurrentUser = {
  id: 'u1',
  username: 'admin',
  nickname: 'Administrator',
  tenantId: 'macau-skylink',
  company: 'Macau Skylink International Cargo Airlines',
  roles: ['admin'],
  permissions: ['*'],
  locale: 'en-US',
  timezone: 'Asia/Macau',
}

const TREE = [
  {
    id: 2, parentId: null, menuType: 'M', code: 'system', name: 'System', i18nKey: 'system',
    permission: null, sort: 2, builtin: true,
    children: [
      {
        id: 4, parentId: 2, menuType: 'C', code: 'role', name: 'Roles', i18nKey: 'role',
        permission: 'system:role:list', sort: 2, builtin: true,
        children: [
          {
            id: 23, parentId: 4, menuType: 'F', code: 'btn-system-role-create', name: 'System role create',
            i18nKey: null, permission: 'system:role:create', sort: 1, builtin: true, children: null,
          },
        ],
      },
    ],
  },
]

describe('Role Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('loads roles and the permission catalog together', async () => {
    rolesApiMock.list.mockResolvedValue([ADMIN_ROLE, ENGINEER_ROLE])
    rolesApiMock.permissions.mockResolvedValue(CATALOG)
    rolesApiMock.permissionTree.mockResolvedValue(TREE)
    const store = useRoleStore()

    await store.loadAll()

    expect(rolesApiMock.list).toHaveBeenCalledTimes(1)
    expect(rolesApiMock.permissions).toHaveBeenCalledTimes(1)
    expect(store.roles).toEqual([ADMIN_ROLE, ENGINEER_ROLE])
    expect(store.permissions).toEqual(CATALOG)
    expect(store.permissionTree).toEqual(TREE)
    expect(store.loading).toBe(false)
  })

  it('clears loading when loading fails', async () => {
    rolesApiMock.list.mockRejectedValue(new Error('network'))
    rolesApiMock.permissions.mockResolvedValue(CATALOG)
    rolesApiMock.permissionTree.mockResolvedValue(TREE)
    const store = useRoleStore()

    await expect(store.loadAll()).rejects.toThrow('network')
    expect(store.loading).toBe(false)
  })

  it('keeps the list in sync after create, update and remove', async () => {
    rolesApiMock.list.mockResolvedValue([ADMIN_ROLE, ENGINEER_ROLE])
    rolesApiMock.permissions.mockResolvedValue(CATALOG)
    rolesApiMock.permissionTree.mockResolvedValue(TREE)
    const store = useRoleStore()
    await store.loadAll()

    const created: RoleItem = {
      id: 9,
      code: 'qa-auditor',
      name: 'QA Auditor',
      builtin: false,
      userCount: 0,
      permissionCodes: ['system:role:list'],
    }
    rolesApiMock.create.mockResolvedValue(created)
    await store.createRole({ code: 'qa-auditor', name: 'QA Auditor', permissionCodes: ['system:role:list'] })
    expect(rolesApiMock.create).toHaveBeenCalledWith({
      code: 'qa-auditor',
      name: 'QA Auditor',
      permissionCodes: ['system:role:list'],
    })
    expect(store.roles.map((role) => role.code)).toEqual(['admin', 'engineer', 'qa-auditor'])

    const updated: RoleItem = {
      ...created,
      name: 'QA Lead',
      permissionCodes: ['system:role:list', 'system:role:create'],
    }
    rolesApiMock.update.mockResolvedValue(updated)
    await store.updateRole(9, { name: 'QA Lead', permissionCodes: updated.permissionCodes })
    expect(store.roles.find((role) => role.id === 9)).toEqual(updated)

    rolesApiMock.remove.mockResolvedValue(undefined)
    await store.removeRole(9)
    expect(rolesApiMock.remove).toHaveBeenCalledWith(9)
    expect(store.roles.map((role) => role.code)).toEqual(['admin', 'engineer'])
    expect(store.saving).toBe(false)
  })

  it('reports action failures without mutating the list', async () => {
    rolesApiMock.list.mockResolvedValue([ADMIN_ROLE, ENGINEER_ROLE])
    rolesApiMock.permissions.mockResolvedValue(CATALOG)
    rolesApiMock.permissionTree.mockResolvedValue(TREE)
    const store = useRoleStore()
    await store.loadAll()

    rolesApiMock.remove.mockRejectedValue(new Error('Role is assigned to users'))
    await expect(store.removeRole(2)).rejects.toThrow('Role is assigned to users')
    expect(store.roles.map((role) => role.code)).toEqual(['admin', 'engineer'])
    expect(store.saving).toBe(false)
  })

  it('derives create/update/delete flags from session permissions', () => {
    const store = useRoleStore()
    const permissionStore = usePermissionStore()

    permissionStore.apply(['engineer'], ['system:role:list'])
    expect(store.canCreate).toBe(false)
    expect(store.canUpdate).toBe(false)
    expect(store.canDelete).toBe(false)

    permissionStore.apply(['admin'], ['system:role:list', 'system:role:create', 'system:role:update'])
    expect(store.canCreate).toBe(true)
    expect(store.canUpdate).toBe(true)
    expect(store.canDelete).toBe(false)

    permissionStore.apply(['admin'], ['system:*'])
    expect(store.canCreate).toBe(true)
    expect(store.canUpdate).toBe(true)
    expect(store.canDelete).toBe(true)
  })

  it('exposes the signed-in roles and resolves their labels', async () => {
    rolesApiMock.list.mockResolvedValue([
      ADMIN_ROLE,
      ENGINEER_ROLE,
      { id: 9, code: 'qa-auditor', name: 'QA Auditor', builtin: false, userCount: 0, permissionCodes: [] },
    ])
    rolesApiMock.permissions.mockResolvedValue(CATALOG)
    rolesApiMock.permissionTree.mockResolvedValue(TREE)
    const store = useRoleStore()
    const userStore = useUserStore()
    userStore.currentUser = { ...PROFILE, roles: ['engineer', 'qa-auditor'] }

    expect(store.currentRoles).toEqual(['engineer', 'qa-auditor'])

    await store.loadAll()
    expect(store.roleLabel('engineer')).not.toBe('engineer')
    expect(store.roleLabel('qa-auditor')).toBe('QA Auditor')
    expect(store.roleLabel('ghost')).toBe('ghost')
  })

  it('reset drops cached management data', async () => {
    rolesApiMock.list.mockResolvedValue([ADMIN_ROLE])
    rolesApiMock.permissions.mockResolvedValue(CATALOG)
    rolesApiMock.permissionTree.mockResolvedValue(TREE)
    const store = useRoleStore()
    await store.loadAll()

    store.reset()

    expect(store.roles).toEqual([])
    expect(store.permissions).toEqual([])
    expect(store.permissionTree).toEqual([])
    expect(store.loading).toBe(false)
    expect(store.saving).toBe(false)
  })

  it('defaults the switcher role and ignores unknown persisted values', () => {
    expect(useRoleStore().currentRole).toBe('')
    localStorage.setItem(SETTING_KEYS.role, 'unknown-role')
    setActivePinia(createPinia())
    expect(useRoleStore().currentRole).toBe('unknown-role')
  })

  it('restores a persisted role and shares updates across store instances', () => {
    localStorage.setItem(SETTING_KEYS.role, 'planner')
    const first = useRoleStore()
    const second = useRoleStore()
    expect(first.currentRole).toBe('planner')
    first.setRole('engineer')
    expect(second.currentRole).toBe('engineer')
    expect(localStorage.getItem(SETTING_KEYS.role)).toBe('engineer')
  })

  it('reloads the switcher role after an account scope switch', () => {
    const store = useRoleStore()
    store.setRole('observer')
    localStorage.setItem(SETTING_KEYS.role, 'admin')
    store.reload()
    expect(store.currentRole).toBe('admin')
  })

  it('offers the real roles granted to the signed-in account with their backend names', () => {
    rolesApiMock.list.mockResolvedValue([ADMIN_ROLE, ENGINEER_ROLE])
    rolesApiMock.permissions.mockResolvedValue(CATALOG)
    rolesApiMock.permissionTree.mockResolvedValue(TREE)
    const store = useRoleStore()
    const userStore = useUserStore()
    userStore.currentUser = {
      ...PROFILE,
      roles: ['admin', 'qa-auditor'],
      roleNames: { admin: '系统管理员', 'qa-auditor': 'QA 审核员' },
    }

    expect(store.switchableRoles.map((role) => role.code)).toEqual(['admin', 'qa-auditor'])
    expect(store.switchableRoles.map((role) => role.name)).toEqual(['系统管理员', 'QA 审核员'])
    expect(store.roleLabel('admin')).toBe('系统管理员')
    expect(store.roleLabel('qa-auditor')).toBe('QA 审核员')
  })

  it('falls back to the first granted role when nothing is selected yet', () => {
    rolesApiMock.list.mockResolvedValue([ADMIN_ROLE])
    rolesApiMock.permissions.mockResolvedValue(CATALOG)
    rolesApiMock.permissionTree.mockResolvedValue(TREE)
    const store = useRoleStore()
    const userStore = useUserStore()
    userStore.currentUser = { ...PROFILE, roles: ['admin'], roleNames: { admin: '系统管理员' } }

    expect(store.currentRole).toBe('')
    expect(store.effectiveRole).toBe('admin')
    expect(store.roleLabel(store.effectiveRole)).toBe('系统管理员')
  })

  it('drops a persisted role that is no longer granted', async () => {
    rolesApiMock.list.mockResolvedValue([ADMIN_ROLE])
    rolesApiMock.permissions.mockResolvedValue(CATALOG)
    rolesApiMock.permissionTree.mockResolvedValue(TREE)
    const store = useRoleStore()
    const userStore = useUserStore()
    userStore.currentUser = { ...PROFILE, roles: ['admin'], roleNames: { admin: '系统管理员' } }
    store.setRole('admin')
    expect(localStorage.getItem(SETTING_KEYS.role)).toBe('admin')

    // The account loses the role: the stale selection is dropped.
    userStore.currentUser = { ...PROFILE, roles: [], roleNames: {} }
    await Promise.resolve()
    await nextTick()
    expect(store.currentRole).toBe('')
    expect(localStorage.getItem(SETTING_KEYS.role)).toBeNull()
  })
})
