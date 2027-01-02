import { beforeEach, describe, expect, it } from 'vitest'
import {
  mockCompanies,
  mockCreateCompany,
  mockCreateTenant,
  mockDeleteCompany,
  mockDeleteTenant,
  mockInitialize,
  mockLicenses,
  mockProvisioningStatus,
  mockTenants,
  mockUpdateLicense,
  mockUpdateTenant,
} from '../mock-platform'
import { mockLogin } from '@/services/auth/mock-auth'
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
    expect(nav[1].children?.map((node) => node.code)).toEqual([
      'tenant', 'provisioning', 'license', 'company',
    ])
    const resourceCodes = (await mockPermissionTree()).flatMap((node) => collectCodes([node]))
    expect(resourceCodes.every((code) => code.startsWith('platform:'))).toBe(true)
  })

  it('manages bilingual names, license validity, module licensing and company structure', async () => {
    const created = await mockCreateTenant({
      code: 'gamma', name: 'Gamma', nameEn: 'Gamma Airlines',
      licenseStart: '2026-01-01', licenseEnd: '2030-12-31',
    })
    expect(created).toMatchObject({
      nameEn: 'Gamma Airlines', isolation: 'shared_db_tenant_id', licenseStatus: 'active',
    })

    await mockInitialize({
      tenantId: created.id, adminUsername: 'admin', adminPassword: 'Init123456', adminNickname: 'Gamma Admin',
    })

    const licenses = await mockLicenses(created.id)
    expect(licenses).toHaveLength(2)
    const updatedLicense = await mockUpdateLicense(created.id, licenses[0].moduleId, {
      startsOn: '2026-01-01', endsOn: '2030-12-31', active: true,
    })
    expect(updatedLicense.licenseStatus).toBe('active')

    const companies = await mockCompanies(created.id)
    expect(companies).toHaveLength(1)
    const branch = await mockCreateCompany(created.id, {
      parentId: companies[0].id, code: 'sub-gamma', name: '子公司',
      nameEn: 'Gamma Branch', companyType: 'subsidiary',
    })
    expect(branch.parentId).toBe(companies[0].id)
    await expect(mockDeleteCompany(companies[0].id)).rejects.toMatchObject({ code: 44009 })
    await expect(mockDeleteCompany(branch.id)).resolves.toBeUndefined()

    await mockUpdateTenant(created.id, {
      name: 'Gamma', licenseStart: '2019-01-01', licenseEnd: '2020-01-01',
    })
    await expect(mockLogin({ tenant: 'gamma', username: 'admin', password: 'Init123456' }))
      .rejects.toMatchObject({ code: 40005 })
  })
})

function collectCodes(nodes: Awaited<ReturnType<typeof mockPermissionTree>>): string[] {
  return nodes.flatMap((node) => [
    ...(node.permission ? [node.permission] : []),
    ...collectCodes(node.children ?? []),
  ])
}
