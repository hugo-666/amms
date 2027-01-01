// Department management types shared by the mock data source and the static /system/department page.
export interface DepartmentRecord {
  id: number
  parentId: number | null
  name: string
  sort: number
  status: number
  remark: string | null
  createdAt: string
  children: DepartmentRecord[]
}

export interface DepartmentPayload {
  parentId: number | null
  name: string
  status: number
  remark: string | null
}
