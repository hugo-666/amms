import { beforeEach, describe, expect, it } from 'vitest'
import {
  mockCreateTenant,
  mockDeleteTenant,
  mockInitialize,
  mockProvisioningStatus,
  mockTenants,
  mockUpdateTenant,
} from '../mock-platform'
import { authenticateMockUser } from '@/services/user-admin/mock-users'
import { mockMenuTree } from '@/services/page-config/mock-page-config'
import { mockPermissionTree } from '@/services/roles/mock-roles'

describe('platform console mock', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('manages tenants and protects the platform tenant', async () => {
    const seeded = await mockTenants()
    expect(seeded.map((tenant) => tenant.code)).toEqual(['macau-skylink', 'platform'])
    const platform = seeded.find((tenant) => tenant.platform)!
    await expect(mockUpdateTenant(platform.id, { name: 'X' })).rejects.toMatchObject({ code: 44003 })
    await expect(mockDeleteTenant(platform.id)).rejects.toMatchObject({ code: 44003 })

    const created = await mockCreateTenant({ code: 'alpha', name: 'Alpha Airlines' })
    expect(created).toMatchObject({ code: 'alpha', platform: false, userCount: 0 })
    await expect(mockCreateTenant({ code: 'alpha', name: 'Dup' })).rejects.toMatchObject({ code: 44002 })

    const edited = await mockUpdateTenant(created.id, { name: 'Alpha Cargo', status: 0 })
    expect(edited).toMatchObject({ name: 'Alpha Cargo', status: 0 })
    await mockDeleteTenant(created.id)
    expect((await mockTenants()).map((tenant) => tenant.code)).not.toContain('alpha')
  })

  it('initializes a tenant without leaking platform menus or permissions', async () => {
    const created = await mockCreateTenant({ code: 'beta', name: 'Beta Airlines' })
    const before = await mockProvisioningStatus(created.id)
    expect(before.initialized).toBe(false)

    const result = await mockInitialize({
      tenantId: created.id,
      adminUsername: 'admin',
      adminPassword: 'Init123456',
      adminNickname: 'Beta Admin',
    })
    expect(result.adminCreated).toBe(true)
    expect(result.menusCreated).toBeGreaterThan(20)
    expect(result.pagesCreated).toBeGreaterThan(10)

    const after = await mockProvisioningStatus(created.id)
    expect(after.initialized).toBe(true)
    expect(after.adminUsername).toBe('admin')
    expect(after.menuCount).toBeGreaterThan(20)

    const account = authenticateMockUser('admin', 'Init123456', 'beta')
    expect(account?.tenantId).toBe('beta')
    expect(authenticateMockUser('admin', '123456', 'macau-skylink')?.tenantId).toBe('macau-skylink')
    expect(authenticateMockUser('admin', 'Init123456', 'platform')).toBeUndefined()

    localStorage.setItem('amms-mock-user', 'admin')
    localStorage.setItem('amms-mock-tenant', 'beta')
    const nav = await mockMenuTree()
    expect(nav.some((node) => node.code === 'platform')).toBe(false)
    expect(nav.some((node) => node.code === 'system')).toBe(true)
    const resourceCodes = (await mockPermissionTree()).flatMap((node) => collectCodes([node]))
    expect(resourceCodes.some((code) => code.startsWith('platform:'))).toBe(false)
    expect(resourceCodes).toContain('system:user:list')

    await expect(mockDeleteTenant(created.id)).rejects.toMatchObject({ code: 44004 })
  })

  it('shows only platform console menus for the platform account', async () => {
    localStorage.setItem('amms-mock-user', 'platform')
    localStorage.setItem('amms-mock-tenant', 'platform')
    const nav = await mockMenuTree()
    expect(nav.map((node) => node.code)).toEqual(['workbench', 'platform'])
    expect(nav[1].children?.map((node) => node.code)).toEqual(['tenant', 'provisioning'])
    const resourceCodes = (await mockPermissionTree()).flatMap((node) => collectCodes([node]))
    expect(resourceCodes.every((code) => code.startsWith('platform:'))).toBe(true)
  })
})

function collectCodes(nodes: Awaited<ReturnType<typeof mockPermissionTree>>): string[] {
  return nodes.flatMap((node) => [
    ...(node.permission ? [node.permission] : []),
    ...collectCodes(node.children ?? []),
  ])
}
