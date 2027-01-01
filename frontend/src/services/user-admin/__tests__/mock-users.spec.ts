import { beforeEach, describe, expect, it } from 'vitest'
import {
  authenticateMockUser,
  findMockUserByUsername,
  mockCreateUser,
  mockDeleteUser,
  mockDepartmentTree,
  mockUpdateUser,
  mockUserPage,
} from '../mock-users'

describe('mock user admin', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('seeds users and the department tree', async () => {
    const tree = mockDepartmentTree()
    expect(tree.map((node) => node.name)).toEqual([
      'General Management',
      'Maintenance & Engineering',
      'Operations Control',
      'Information Technology',
      'Safety & Compliance',
    ])
    const it = tree.find((node) => node.name === 'Information Technology')!
    expect(it.children.map((node) => node.name)).toContain('IT Operations')

    const page = await mockUserPage({})
    expect(page.total).toBe(5)
    expect(page.records.map((user) => user.username)).toEqual(['superadmin', 'itops', 'observer', 'vben', 'admin'])
    expect(page.records[0]).toMatchObject({
      username: 'superadmin',
      nickname: '全功能管理员',
      englishName: 'Super Administrator',
      roleCodes: ['superadmin'],
      status: 1,
    })
    expect(page.records[1]).toMatchObject({
      departmentName: 'IT Operations',
      gender: 'male',
      status: 1,
      nickname: '运维管理员',
      englishName: 'IT Operations',
      employeeNo: 'S0004',
      userType: 'administrator',
      email: 'itops@macauskylink.com',
      phone: '+853 2888 0004',
      accountExpired: 0,
      accountLocked: 0,
    })
    expect(page.records[0]).not.toHaveProperty('password')
    expect(page.records[0]).not.toHaveProperty('passwordHash')
    // The full-access demo account signs in with its seeded role.
    const superadmin = authenticateMockUser('superadmin', 'super123')
    expect(superadmin?.username).toBe('superadmin')
    expect(superadmin?.roleCodes).toEqual(['superadmin'])
  })

  it('adds the full-access account to stale storage once without resurrecting deleted accounts', async () => {
    // Simulate a browser that stored users before the superadmin seed existed.
    const stored = (await mockUserPage({ pageSize: 100 })).records
    const withoutSuperadmin = stored.filter((user) => user.username !== 'superadmin')
    localStorage.setItem('amms-mock-users', JSON.stringify(
      withoutSuperadmin.map((user) => ({ ...user, password: 'x', passwordHash: undefined })),
    ))
    localStorage.removeItem('amms-mock-users-seed')

    const merged = await mockUserPage({})
    expect(merged.total).toBe(5)
    expect(merged.records.map((user) => user.username)).toContain('superadmin')

    // Deleting it later must not bring it back on the next load.
    await mockDeleteUser(merged.records.find((user) => user.username === 'superadmin')!.id)
    expect((await mockUserPage({})).records.map((user) => user.username)).not.toContain('superadmin')
  })

  it('filters users by search fields, department descendants and paginates', async () => {
    expect((await mockUserPage({ username: 'itops' })).records.map((u) => u.username)).toEqual(['itops'])
    expect((await mockUserPage({ userId: 2 })).records.map((u) => u.username)).toEqual(['vben'])
    expect((await mockUserPage({ gender: 'female' })).records.map((u) => u.username)).toEqual(['observer'])
    expect((await mockUserPage({ status: 0 })).total).toBe(0)
    expect((await mockUserPage({ remark: 'engineer' })).records.map((u) => u.username)).toEqual(['vben'])
    expect((await mockUserPage({ createdFrom: '2026-12-20', createdTo: '2026-12-20' })).total).toBe(5)
    expect((await mockUserPage({ createdFrom: '2026-12-21' })).total).toBe(0)

    // Information Technology (4) includes its child IT Operations (12)
    expect((await mockUserPage({ departmentId: 4 })).records.map((u) => u.username)).toEqual(['itops'])
    // Maintenance & Engineering (2) covers Production Planning (vben) and Quality Assurance (observer)
    expect((await mockUserPage({ departmentId: 2 })).records.map((u) => u.username).sort()).toEqual([
      'observer',
      'vben',
    ])

    const secondPage = await mockUserPage({ page: 2, pageSize: 2 })
    expect(secondPage.records.map((u) => u.username)).toEqual(['observer', 'vben'])
    expect(secondPage.total).toBe(5)
  })

  it('creates, updates and deletes users with protection rules', async () => {
    const basePayload = {
      username: 'qa_user',
      nickname: '测试用户',
      englishName: 'QA User',
      employeeNo: 'S9001',
      userType: 'auditor' as const,
      email: 'qa.user@macauskylink.com',
      phone: '+853 2888 9001',
      accountValidUntil: '2027-12-31',
      accountExpired: 0,
      accountLocked: 1,
      password: 'qa123456',
      gender: 'female' as const,
      status: 1,
      departmentId: 6,
      remark: 'QA remark',
      roleCodes: ['engineer'],
    }
    const created = await mockCreateUser(basePayload)
    expect(created).toMatchObject({
      username: 'qa_user',
      nickname: '测试用户',
      englishName: 'QA User',
      employeeNo: 'S9001',
      userType: 'auditor',
      email: 'qa.user@macauskylink.com',
      phone: '+853 2888 9001',
      accountValidUntil: '2027-12-31',
      accountExpired: 0,
      accountLocked: 1,
      departmentName: 'Production Planning & Control',
      roleCodes: ['engineer'],
      status: 1,
    })
    expect(created).not.toHaveProperty('password')
    expect(authenticateMockUser('qa_user', 'qa123456')?.username).toBe('qa_user')
    expect(authenticateMockUser('qa_user', 'wrong-pass')).toBeUndefined()

    await expect(mockCreateUser(basePayload)).rejects.toMatchObject({ code: 41007, status: 409 })
    await expect(
      mockCreateUser({ ...basePayload, username: 'qa_bad_role', roleCodes: ['ghost'] })
    ).rejects.toMatchObject({ code: 41010 })
    await expect(
      mockCreateUser({ ...basePayload, username: 'qa_bad_dept', departmentId: 999 })
    ).rejects.toMatchObject({ code: 41009 })
    await expect(
      mockCreateUser({ ...basePayload, username: 'qa_bad_email', email: 'not-an-email' })
    ).rejects.toMatchObject({ status: 400 })

    const updated = await mockUpdateUser(created.id, {
      nickname: 'QA Lead',
      englishName: 'QA Lead EN',
      employeeNo: 'S9002',
      userType: 'administrator',
      email: 'qa.lead@macauskylink.com',
      phone: '+853 2888 9002',
      accountValidUntil: '2028-06-30',
      accountExpired: 1,
      accountLocked: 0,
      gender: 'male',
      status: 0,
      departmentId: 7,
      remark: '',
      roleCodes: ['engineer', 'observer'],
    })
    expect(updated).toMatchObject({
      nickname: 'QA Lead',
      englishName: 'QA Lead EN',
      employeeNo: 'S9002',
      userType: 'administrator',
      email: 'qa.lead@macauskylink.com',
      accountValidUntil: '2028-06-30',
      accountExpired: 1,
      accountLocked: 0,
      status: 0,
      gender: 'male',
      departmentName: 'Line Maintenance',
      remark: null,
      updatedBy: 'system',
    })
    expect(updated.roleCodes).toEqual(['engineer', 'observer'])
    // Disabled users cannot sign in
    expect(authenticateMockUser('qa_user', 'qa123456')).toBeUndefined()
    expect(findMockUserByUsername('qa_user')).toBeUndefined()

    // Re-enable with a new password
    await mockUpdateUser(created.id, {
      nickname: 'QA Lead',
      password: 'newpass123',
      gender: 'male',
      status: 1,
      departmentId: 7,
      remark: 'Active again',
      roleCodes: ['engineer'],
    })
    expect(authenticateMockUser('qa_user', 'qa123456')).toBeUndefined()
    expect(authenticateMockUser('qa_user', 'newpass123')?.username).toBe('qa_user')

    // Current account cannot delete itself
    localStorage.setItem('amms-mock-user', 'qa_user')
    await expect(mockDeleteUser(created.id)).rejects.toMatchObject({ code: 41008, status: 409 })
    // ... nor be disabled
    await expect(
      mockUpdateUser(created.id, {
        nickname: 'QA Lead',
        gender: 'male',
        status: 0,
        departmentId: 7,
        remark: null,
        roleCodes: ['engineer'],
      })
    ).rejects.toMatchObject({ code: 41008, status: 409 })

    // Built-in admin is protected for other signed-in users
    localStorage.setItem('amms-mock-user', 'vben')
    await expect(mockDeleteUser(1)).rejects.toMatchObject({ code: 41008, status: 409 })
    await expect(
      mockUpdateUser(1, {
        nickname: 'Administrator',
        gender: 'male',
        status: 1,
        departmentId: 1,
        remark: null,
        roleCodes: ['engineer'],
      })
    ).rejects.toMatchObject({ code: 41008, status: 409 })

    await mockDeleteUser(created.id)
    expect((await mockUserPage({ username: 'qa_user' })).total).toBe(0)
    await expect(mockDeleteUser(created.id)).rejects.toMatchObject({ code: 41006, status: 404 })
  })
})
