import { beforeEach, describe, expect, it } from 'vitest'
import {
  MOCK_ACCOUNT_ROLES,
  MOCK_PERMISSIONS,
  getMockRolePermissionCodes,
  mockCreateRole,
  mockDeleteRole,
  mockListPermissions,
  mockListRoles,
  mockPermissionTree,
  mockUpdateRole,
} from '../mock-roles'

describe('mock roles', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('seeds the built-in sample roles including it_ops', async () => {
    const roles = await mockListRoles()

    expect(roles.map((role) => role.code)).toEqual([
      'admin', 'engineer', 'observer', 'it_ops', 'superadmin', 'platform_admin',
    ])
    const admin = roles.find((role) => role.code === 'admin')!
    expect(admin.builtin).toBe(true)
    expect(admin.permissionCodes).toEqual([
      ...MOCK_PERMISSIONS.map((p) => p.code).slice(0, 16),
      'system:user:create', 'system:user:update', 'system:user:delete',
      'system:department:create', 'system:department:update', 'system:department:delete',
      'system:permission:list',
    ])
    expect(admin.permissionCodes).not.toContain('system:page:design')
    expect(roles.find((role) => role.code === 'engineer')!.permissionCodes).toEqual([
      'system:user:list',
      'system:role:list',
    ])
    expect(roles.find((role) => role.code === 'observer')!.permissionCodes).toEqual([])
    expect(roles.find((role) => role.code === 'it_ops')!.permissionCodes).toContain('system:page:design')
    expect(roles.find((role) => role.code === 'it_ops')!.permissionCodes).toContain('market:module:subscribe')
    const superadmin = roles.find((role) => role.code === 'superadmin')!
    expect(superadmin.builtin).toBe(true)
    expect(superadmin.permissionCodes).toEqual(
      MOCK_PERMISSIONS.filter((p) => !p.code.startsWith('platform:')).map((p) => p.code),
    )
    expect(superadmin.permissionCodes).not.toContain('platform:tenant:list')
    expect(roles.find((role) => role.code === 'platform_admin')!.permissionCodes).toEqual(
      MOCK_PERMISSIONS.filter((p) => p.code.startsWith('platform:')).map((p) => p.code),
    )
    expect(await mockListPermissions()).toHaveLength(36)
  })

  it('binds each mock account to its role and permission codes', () => {
    expect(MOCK_ACCOUNT_ROLES).toEqual({
      admin: 'admin', vben: 'engineer', observer: 'observer', itops: 'it_ops',
      superadmin: 'superadmin', platform: 'platform_admin',
    })
    expect(getMockRolePermissionCodes('admin')).toHaveLength(23)
    expect(getMockRolePermissionCodes('engineer')).toEqual(['system:user:list', 'system:role:list'])
    expect(getMockRolePermissionCodes('observer')).toEqual([])
    expect(getMockRolePermissionCodes('it_ops')).toContain('system:page:publish')
    expect(getMockRolePermissionCodes('superadmin')).toHaveLength(36)
    expect(getMockRolePermissionCodes('ghost')).toEqual([])
  })

  it('reconciles stale localStorage built-in roles with newly added permission codes', () => {
    localStorage.setItem('amms-mock-roles', JSON.stringify([
      { id: 1, code: 'admin', name: 'Administrator', builtin: true, userCount: 1, permissionCodes: ['system:user:list', 'market:plughub:list'] },
      { id: 2, code: 'engineer', name: 'Engineer', builtin: false, userCount: 1, permissionCodes: ['system:user:list', 'obsolete:code'] },
      { id: 4, code: 'it_ops', name: 'IT Operations', builtin: true, userCount: 1, permissionCodes: ['system:menu:update', 'market:plughub:list', 'maintenance:workorder:list', 'obsolete:code'] },
    ]))

    const itOps = getMockRolePermissionCodes('it_ops')
    expect(itOps).toEqual(expect.arrayContaining([
      'market:moduhub:list', 'market:plughub:list', 'market:module:manage', 'market:module:subscribe',
      'maintenance:workorder:list',
    ]))
    expect(itOps).not.toContain('obsolete:code')
    expect(getMockRolePermissionCodes('engineer')).toEqual(['system:user:list'])
    expect(getMockRolePermissionCodes('admin')).toHaveLength(23)
    const persisted = JSON.parse(localStorage.getItem('amms-mock-roles')!) as Array<{ code: string; permissionCodes: string[] }>
    expect(persisted.find((role) => role.code === 'it_ops')!.permissionCodes).toContain('market:moduhub:list')
  })

  it('exposes the M/C/F permission resource tree with all 36 codes', async () => {
    const tree = await mockPermissionTree()

    // Top level: visible directories plus the hidden reserved directory.
    expect(tree.some((node) => node.code === 'reserved')).toBe(true)
    const system = tree.find((node) => node.code === 'system')!
    expect(system.menuType).toBe('M')

    // Every catalog code appears exactly once across C access rights and F buttons.
    const codes: string[] = []
    const walk = (nodes: typeof tree): void => {
      for (const node of nodes) {
        if (node.permission) codes.push(node.permission)
        if (node.children?.length) walk(node.children)
      }
    }
    walk(tree)
    expect(codes).toHaveLength(36)
    expect(new Set(codes)).toEqual(new Set(MOCK_PERMISSIONS
      .filter((p) => !p.code.startsWith('platform:')).map((p) => p.code)))

    // User management: menu access + three buttons.
    const user = system.children!.find((node) => node.code === 'user')!
    expect(user.menuType).toBe('C')
    expect(user.permission).toBe('system:user:list')
    expect(user.children!.map((node) => node.permission)).toEqual([
      'system:user:create', 'system:user:update', 'system:user:delete',
    ])
    expect(user.children!.every((node) => node.menuType === 'F')).toBe(true)

    // maintenance / mro codes without a host menu live under reserved.
    const reserved = tree.find((node) => node.code === 'reserved')!
    expect(reserved.children!.map((node) => node.permission)).toEqual([
      'maintenance:workorder:list', 'maintenance:approval:list', 'mro:release:list', 'mro:stock:list',
    ])
  })

  it('isolates the platform console permission tree from tenant permissions', async () => {
    localStorage.setItem('amms-mock-tenant', 'platform')
    const tree = await mockPermissionTree()
    const codes: string[] = []
    const walk = (nodes: typeof tree): void => {
      for (const node of nodes) {
        if (node.permission) codes.push(node.permission)
        if (node.children?.length) walk(node.children)
      }
    }
    walk(tree)
    expect(codes).toHaveLength(12)
    expect(codes.every((code) => code.startsWith('platform:'))).toBe(true)
    expect(await mockListPermissions()).toHaveLength(12)
    expect(getMockRolePermissionCodes('platform_admin')).toEqual(codes)
  })

  it('creates, updates and deletes custom roles and persists them', async () => {
    const created = await mockCreateRole({
      code: 'qa-auditor',
      name: 'QA Auditor',
      permissionCodes: ['system:role:list'],
    })
    expect(created).toMatchObject({ code: 'qa-auditor', builtin: false, userCount: 0 })

    const updated = await mockUpdateRole(created.id, {
      name: 'QA Lead',
      permissionCodes: ['system:role:list', 'system:role:create'],
    })
    expect(updated.name).toBe('QA Lead')
    expect((await mockListRoles()).map((role) => role.code)).toContain('qa-auditor')

    await mockDeleteRole(created.id)
    expect((await mockListRoles()).map((role) => role.code)).toEqual([
      'admin', 'engineer', 'observer', 'it_ops', 'superadmin', 'platform_admin',
    ])
  })

  it('enforces the same protection rules as the backend', async () => {
    await expect(
      mockCreateRole({ code: 'engineer', name: 'Dup', permissionCodes: [] }),
    ).rejects.toMatchObject({ code: 41002 })
    await expect(mockCreateRole({ code: 'Bad Code', name: 'X', permissionCodes: [] })).rejects.toMatchObject({
      code: 400,
    })
    await expect(
      mockCreateRole({ code: 'auditor', name: 'Auditor', permissionCodes: ['nope:perm'] }),
    ).rejects.toMatchObject({ code: 41005 })

    await expect(mockUpdateRole(1, { name: 'Root', permissionCodes: [] })).rejects.toMatchObject({
      code: 41004,
    })
    await expect(mockDeleteRole(1)).rejects.toMatchObject({ code: 41004 })
    await expect(mockDeleteRole(2)).rejects.toMatchObject({ code: 41003 })
    await expect(mockDeleteRole(999)).rejects.toMatchObject({ code: 41001 })
  })
})
