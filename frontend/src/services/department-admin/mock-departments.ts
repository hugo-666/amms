// Mock-backed department store for the static /system/department page.
// Also the single source of truth for the department tree used by the user management page
// (mock-users.ts) and the mock user dialog's department selector.
// Seed mirrors Flyway V6__system_user.sql (15 departments) and persists to localStorage.
import { ApiError } from '@/utils/request'
import type { DepartmentNode } from '@/types/system-user'
import type { DepartmentPayload, DepartmentRecord } from '@/types/system-department'

const STORAGE_KEY = 'amms-mock-departments'
const USERS_STORAGE_KEY = 'amms-mock-users'
/** Mirrors SEED_USERS in mock-users.ts — used when the user store has not been seeded yet. */
const DEFAULT_ASSIGNED_DEPARTMENT_IDS = [1, 6, 9, 12]
const NAME_MAX = 64
const REMARK_MAX = 255

interface StoredDepartment {
  id: number
  parentId: number | null
  name: string
  sort: number
  status: number
  remark: string | null
  createdAt: string
}

const SEED_DEPARTMENTS: StoredDepartment[] = [
  { id: 1, parentId: null, name: 'General Management', sort: 1, status: 1, remark: 'Executive office and company-wide governance.', createdAt: '2026-11-02T09:00:00' },
  { id: 2, parentId: null, name: 'Maintenance & Engineering', sort: 2, status: 1, remark: 'Engineering division overseeing aircraft maintenance.', createdAt: '2026-11-02T09:05:00' },
  { id: 6, parentId: 2, name: 'Production Planning & Control', sort: 1, status: 1, remark: 'Production planning, work packages and maintenance schedules.', createdAt: '2026-11-02T09:10:00' },
  { id: 7, parentId: 2, name: 'Line Maintenance', sort: 2, status: 1, remark: 'Line maintenance teams and daily aircraft checks.', createdAt: '2026-11-02T09:15:00' },
  { id: 8, parentId: 2, name: 'Heavy Maintenance', sort: 3, status: 1, remark: 'Base maintenance, C-check and modification projects.', createdAt: '2026-11-02T09:20:00' },
  { id: 9, parentId: 2, name: 'Quality Assurance', sort: 4, status: 1, remark: 'Quality assurance and maintenance record compliance.', createdAt: '2026-11-02T09:25:00' },
  { id: 3, parentId: null, name: 'Operations Control', sort: 3, status: 1, remark: 'Operations control centre for daily flight support.', createdAt: '2026-11-02T09:30:00' },
  { id: 10, parentId: 3, name: 'Dispatch', sort: 1, status: 1, remark: 'Flight dispatch and operational coordination.', createdAt: '2026-11-02T09:35:00' },
  { id: 11, parentId: 3, name: 'Ground Operations', sort: 2, status: 1, remark: 'Ground handling, ramp and workshop support.', createdAt: '2026-11-02T09:40:00' },
  { id: 4, parentId: null, name: 'Information Technology', sort: 4, status: 1, remark: 'IT division responsible for business systems.', createdAt: '2026-11-02T09:45:00' },
  { id: 12, parentId: 4, name: 'IT Operations', sort: 1, status: 1, remark: 'Infrastructure, AMMS administration and support desk.', createdAt: '2026-11-02T09:50:00' },
  { id: 13, parentId: 4, name: 'Application Development', sort: 2, status: 1, remark: 'Internal application development and system integrations.', createdAt: '2026-11-02T09:55:00' },
  { id: 5, parentId: null, name: 'Safety & Compliance', sort: 5, status: 1, remark: 'Safety management and regulatory compliance.', createdAt: '2026-11-02T10:00:00' },
  { id: 14, parentId: 5, name: 'Safety Audit', sort: 1, status: 1, remark: 'Internal safety audits and risk assessments.', createdAt: '2026-11-02T10:05:00' },
  { id: 15, parentId: 5, name: 'Compliance Monitoring', sort: 2, status: 1, remark: 'Compliance monitoring and regulatory reporting.', createdAt: '2026-11-02T10:10:00' },
]

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function fail(message: string, code: number, status: number): never {
  throw new ApiError(message, { code, status })
}

function nowLocalIso(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

function load(): StoredDepartment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed) && parsed.length) {
        return (parsed as StoredDepartment[]).map((item) => ({
          ...item,
          remark: item.remark ?? null,
        }))
      }
    }
  } catch {
    // Corrupted storage: fall through and reseed.
  }
  const seeded = clone(SEED_DEPARTMENTS)
  save(seeded)
  return seeded
}

function save(departments: StoredDepartment[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(departments))
}

function sortSiblings(list: StoredDepartment[]): StoredDepartment[] {
  return [...list].sort((a, b) => a.sort - b.sort || a.id - b.id)
}

function toRecord(department: StoredDepartment, all: StoredDepartment[]): DepartmentRecord {
  const children = sortSiblings(all.filter((item) => item.parentId === department.id)).map((child) =>
    toRecord(child, all)
  )
  return {
    id: department.id,
    parentId: department.parentId,
    name: department.name,
    sort: department.sort,
    status: department.status,
    remark: department.remark,
    createdAt: department.createdAt,
    children,
  }
}

function normalizeName(value: string | undefined | null): string {
  const name = (value ?? '').trim()
  if (!name) fail('Department name is required', 42001, 400)
  if (name.length > NAME_MAX) fail(`Department name must be at most ${NAME_MAX} characters`, 42001, 400)
  return name
}

function normalizeRemark(value: string | null | undefined): string | null {
  const remark = (value ?? '').trim()
  if (remark.length > REMARK_MAX) fail(`Remark must be at most ${REMARK_MAX} characters`, 42001, 400)
  return remark || null
}

function normalizeStatus(value: number | null | undefined, fallback: number): number {
  const status = value == null ? fallback : value
  if (status !== 0 && status !== 1) fail('Invalid status', 42001, 400)
  return status
}

function assertParent(all: StoredDepartment[], parentId: number | null, selfId: number | null): void {
  if (parentId == null) return
  if (!all.some((item) => item.id === parentId)) fail('Parent department not found', 42005, 400)
  if (selfId != null && mockDepartmentWithDescendants(selfId).has(parentId)) {
    fail('Parent department cannot be the department itself or its descendant', 42005, 400)
  }
}

function assertUniqueSiblingName(all: StoredDepartment[], parentId: number | null, name: string, selfId: number | null): void {
  const duplicate = all.some(
    (item) =>
      item.id !== selfId &&
      item.parentId === parentId &&
      item.name.toLowerCase() === name.toLowerCase()
  )
  if (duplicate) fail('Department name already exists under the same parent', 42002, 409)
}

function assignedDepartmentIds(): Set<number> {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed) && parsed.length) {
        const ids = (parsed as Array<{ departmentId?: number | null }>)
          .map((user) => user?.departmentId)
          .filter((id): id is number => typeof id === 'number')
        return new Set(ids)
      }
    }
  } catch {
    // Ignore corrupted user storage and fall back to the seeded assignments.
  }
  return new Set(DEFAULT_ASSIGNED_DEPARTMENT_IDS)
}

/** Active + disabled department existence check (used by user mock validation). */
export function mockDepartmentExists(id: number): boolean {
  return load().some((item) => item.id === id)
}

export function mockDepartmentName(id: number | null): string | null {
  if (id == null) return null
  return load().find((item) => item.id === id)?.name ?? null
}

/** The department itself plus every descendant (BFS). */
export function mockDepartmentWithDescendants(rootId: number): Set<number> {
  const all = load()
  const collected = new Set<number>()
  const queue = [rootId]
  while (queue.length) {
    const current = queue.shift() as number
    if (collected.has(current)) continue
    collected.add(current)
    for (const item of all) {
      if (item.parentId === current && !collected.has(item.id)) queue.push(item.id)
    }
  }
  return collected
}

/** Minimal tree for selectors and the user page sidebar. */
export function mockDepartmentTree(): DepartmentNode[] {
  const all = load()
  const attach = (parentId: number | null): DepartmentNode[] =>
    sortSiblings(all.filter((item) => item.parentId === parentId)).map((item) => ({
      id: item.id,
      parentId: item.parentId,
      name: item.name,
      status: item.status,
      children: attach(item.id),
    }))
  return attach(null)
}

/** Full tree for the department management table. */
export function mockDepartmentRecordTree(): DepartmentRecord[] {
  const all = load()
  return sortSiblings(all.filter((item) => item.parentId === null)).map((item) => toRecord(item, all))
}

export async function mockCreateDepartment(payload: DepartmentPayload): Promise<DepartmentRecord> {
  const all = load()
  const name = normalizeName(payload.name)
  const parentId = payload.parentId ?? null
  assertParent(all, parentId, null)
  assertUniqueSiblingName(all, parentId, name, null)
  const status = normalizeStatus(payload.status, 1)
  const remark = normalizeRemark(payload.remark)
  const siblings = all.filter((item) => item.parentId === parentId)
  const sort = siblings.reduce((max, item) => Math.max(max, item.sort), 0) + 1
  const created: StoredDepartment = {
    id: all.reduce((max, item) => Math.max(max, item.id), 0) + 1,
    parentId,
    name,
    sort,
    status,
    remark,
    createdAt: nowLocalIso(),
  }
  const next = [...all, created]
  save(next)
  return toRecord(created, next)
}

export async function mockUpdateDepartment(id: number, payload: DepartmentPayload): Promise<DepartmentRecord> {
  const all = load()
  const target = all.find((item) => item.id === id)
  if (!target) fail('Department not found', 42001, 404)
  const name = normalizeName(payload.name)
  const parentId = payload.parentId ?? null
  assertParent(all, parentId, id)
  assertUniqueSiblingName(all, parentId, name, id)
  const status = normalizeStatus(payload.status, target.status)
  const remark = normalizeRemark(payload.remark)
  const updated: StoredDepartment = { ...target, parentId, name, status, remark }
  const next = all.map((item) => (item.id === id ? updated : item))
  save(next)
  return toRecord(updated, next)
}

export async function mockDeleteDepartment(id: number): Promise<void> {
  const all = load()
  const target = all.find((item) => item.id === id)
  if (!target) fail('Department not found', 42001, 404)
  if (all.some((item) => item.parentId === id)) {
    fail('Department has child departments', 42003, 409)
  }
  if (assignedDepartmentIds().has(id)) {
    fail('Department has assigned users', 42004, 409)
  }
  save(all.filter((item) => item.id !== id))
}
