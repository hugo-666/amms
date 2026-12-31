import { http } from '@/utils/request'
import type { WorkbenchSummary } from '@/types/workbench'

export const workbenchApi = {
  summary: () => http.get<WorkbenchSummary>('/workbench/summary'),
}
