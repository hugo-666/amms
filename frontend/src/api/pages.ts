import { http } from '@/utils/request'
import type { PageItem, PageVersionItem } from '@/types/page-config'

export const pagesApi = {
  list: () => http.get<PageItem[]>('/system/pages'),
  get: (id: number) => http.get<PageItem>(`/system/pages/${id}`),
  versions: (id: number) => http.get<PageVersionItem[]>(`/system/pages/${id}/versions`),
  saveDraft: (id: number, layoutJson: string, changeNote?: string) =>
    http.put<PageItem>(`/system/pages/${id}/draft`, { layoutJson, changeNote }),
  publish: (id: number, changeNote?: string) =>
    http.post<PageItem>(`/system/pages/${id}/publish`, { changeNote }),
  rollback: (id: number, version: number) =>
    http.post<PageItem>(`/system/pages/${id}/rollback/${version}`),
  /** Published layout for /p/:pageCode runtime rendering. */
  runtime: (code: string) => http.get<PageItem>(`/pages/${code}`),
}
