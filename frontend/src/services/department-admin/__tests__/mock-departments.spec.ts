import { beforeEach, describe, expect, it } from 'vitest'
import {
  mockCreateDepartment,
  mockDeleteDepartment,
  mockDepartmentName,
  mockDepartmentRecordTree,
  mockDepartmentTree,
  mockDepartmentWithDescendants,
  mockUpdateDepartment,
} from '../mock-departments'
import { mockCreateUser, mockUserPage } from '@/services/user-admin/mock-users'

interface TreeRow {
  id: number
  name: string
  status: number
  remark: string | null
  createdAt: string
  children: TreeRow[]
}

function flatten(nodes: TreeRow[]): TreeRow[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children)])
}

function findNode(nodes: TreeRow[], id: number): TreeRow | undefined {
  return flatten(nodes).find((node) => node.id === id)
}

describe('mock department admin', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('seeds the 15 departments as a tree with status, remark and createdAt', () => {
    const tree = mockDepartmentRecordTree()
    expect(tree.map((node) => node.name)).toEqual([
      'General Management',
      'Maintenance & Engineering',
      'Operations Control',
      'Information Technology',
      'Safety & Compliance',
    ])
    const all = flatten(tree as unknown as TreeRow[])
    expect(all).toHaveLength(15)
    expect(findNode(tree as unknown as TreeRow[], 2)!.children.map((child) => child.name)).toEqual([
      'Production Planning & Control',
      'Line Maintenance',
      'Heavy Maintenance',
      'Quality Assurance',
    ])
    expect(findNode(tree as unknown as TreeRow[], 12)).toMatchObject({
      name: 'IT Operations',
      status: 1,
      createdAt: '2026-11-02T09:50:00',
    })
    expect(findNode(tree as unknown as TreeRow[], 12)!.remark).toContain('Infrastructure')
    expect(mockDepartmentName(12)).toBe('IT Operations')
    expect(mockDepartmentName(null)).toBeNull()
    expect(mockDepartmentWithDescendants(2)).toEqual(new Set([2, 6, 7, 8, 9]))
    expect(mockDepartmentTree().find((node) => node.id === 4)!.children.map((c) => c.id)).toEqual([12, 13])
  })

  it('creates root and child departments and rejects duplicate sibling names', async () => {
    const root = await mockCreateDepartment({ parentId: null, name: 'Finance', status: 1, remark: null })
    expect(root).toMatchObject({ parentId: null, name: 'Finance', sort: 6, status: 1, remark: null })
    expect(root.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/)

    const child = await mockCreateDepartment({ parentId: root.id, name: 'Accounting', status: 0, remark: ' Ledger ' })
    expect(child).toMatchObject({ parentId: root.id, sort: 1, status: 0, remark: 'Ledger' })
    expect(mockDepartmentRecordTree().map((node) => node.name)).toContain('Finance')

    // Same name under a different parent is allowed, same parent is rejected (case-insensitive).
    await expect(
      mockCreateDepartment({ parentId: root.id, name: 'accounting', status: 1, remark: null })
    ).rejects.toMatchObject({ code: 42002, status: 409 })
    await expect(
      mockCreateDepartment({ parentId: 1, name: 'Accounting', status: 1, remark: null })
    ).resolves.toMatchObject({ parentId: 1 })

    await expect(
      mockCreateDepartment({ parentId: 999, name: 'Ghost', status: 1, remark: null })
    ).rejects.toMatchObject({ code: 42005, status: 400 })
    await expect(
      mockCreateDepartment({ parentId: null, name: '   ', status: 1, remark: null })
    ).rejects.toMatchObject({ code: 42001, status: 400 })
  })

  it('updates name, status, remark and parent with cycle and duplicate guards', async () => {
    const updated = await mockUpdateDepartment(7, {
      parentId: 2,
      name: 'Line Maintenance',
      status: 0,
      remark: 'Night shift',
    })
    expect(updated).toMatchObject({ id: 7, parentId: 2, status: 0, remark: 'Night shift' })

    // Move "Line Maintenance" under "Heavy Maintenance" (sibling) works and updates the tree.
    await mockUpdateDepartment(7, { parentId: 8, name: 'Line Maintenance', status: 1, remark: null })
    expect(findNode(mockDepartmentRecordTree() as unknown as TreeRow[], 8)!.children.map((c) => c.id)).toEqual([7])

    // Moving a department under its own descendant or itself is rejected.
    await expect(
      mockUpdateDepartment(2, { parentId: 8, name: 'Maintenance & Engineering', status: 1, remark: null })
    ).rejects.toMatchObject({ code: 42005, status: 400 })
    await expect(
      mockUpdateDepartment(2, { parentId: 2, name: 'Maintenance & Engineering', status: 1, remark: null })
    ).rejects.toMatchObject({ code: 42005, status: 400 })

    // Sibling duplicate name is rejected.
    await expect(
      mockUpdateDepartment(7, { parentId: null, name: 'General Management', status: 1, remark: null })
    ).rejects.toMatchObject({ code: 42002, status: 409 })
    await expect(
      mockUpdateDepartment(999, { parentId: null, name: 'Missing', status: 1, remark: null })
    ).rejects.toMatchObject({ code: 42001, status: 404 })
  })

  it('blocks deleting departments with children or assigned users and deletes leaves', async () => {
    await expect(mockDeleteDepartment(2)).rejects.toMatchObject({ code: 42003, status: 409 })
    // IT Operations (12) is the department of the seeded mock user itops.
    await expect(mockDeleteDepartment(12)).rejects.toMatchObject({ code: 42004, status: 409 })
    // General Management (1) is the department of the seeded mock admin.
    await expect(mockDeleteDepartment(1)).rejects.toMatchObject({ code: 42004, status: 409 })

    const temp = await mockCreateDepartment({ parentId: 4, name: 'Temp Team', status: 1, remark: null })
    await expect(mockDeleteDepartment(temp.id)).resolves.toBeUndefined()
    expect(findNode(mockDepartmentRecordTree() as unknown as TreeRow[], temp.id)).toBeUndefined()
    await expect(mockDeleteDepartment(temp.id)).rejects.toMatchObject({ code: 42001, status: 404 })
  })

  it('shares the department store with the user management mock', async () => {
    const temp = await mockCreateDepartment({ parentId: 4, name: 'Platform Team', status: 1, remark: null })
    const user = await mockCreateUser({
      username: 'qa_dept_user',
      nickname: 'Dept User',
      password: 'qa123456',
      gender: null,
      status: 1,
      departmentId: temp.id,
      remark: null,
      roleCodes: [],
    })
    expect(user.departmentName).toBe('Platform Team')
    expect((await mockUserPage({ departmentId: temp.id })).records.map((item) => item.username)).toEqual(['qa_dept_user'])

    // The user tree (departments service / user page sidebar) sees the new department too.
    expect(mockDepartmentTree().find((node) => node.id === 4)!.children.map((c) => c.name)).toContain('Platform Team')
    // And it cannot be deleted while the user is assigned to it.
    await expect(mockDeleteDepartment(temp.id)).rejects.toMatchObject({ code: 42004, status: 409 })
  })
})
