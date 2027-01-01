// Department management adapter used by the static /system/department page.
// Data source: local mock store (localStorage) shared with the user page's department tree.
// Backend department endpoints are not implemented yet; when they land, swap these methods to src/api.
import type { DepartmentPayload, DepartmentRecord } from '@/types/system-department'

const mock = () => import('./mock-departments')

export const departmentsService = {
  async list(): Promise<DepartmentRecord[]> {
    return (await mock()).mockDepartmentRecordTree()
  },
  async create(payload: DepartmentPayload): Promise<DepartmentRecord> {
    return (await mock()).mockCreateDepartment(payload)
  },
  async update(id: number, payload: DepartmentPayload): Promise<DepartmentRecord> {
    return (await mock()).mockUpdateDepartment(id, payload)
  },
  async remove(id: number): Promise<void> {
    return (await mock()).mockDeleteDepartment(id)
  },
}
