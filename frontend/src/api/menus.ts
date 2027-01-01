import { http } from '@/utils/request'
import type { MenuCreatePayload, MenuNode, MenuUpdatePayload } from '@/types/page-config'

export const menusApi = {
  /** Visible menu tree for the current user. */
  tree: () => http.get<MenuNode[]>('/menus'),
  /** Full management tree (IT operations). */
  all: () => http.get<MenuNode[]>('/menus/all'),
  create: (payload: MenuCreatePayload) => http.post<MenuNode>('/menus', payload),
  update: (id: number, payload: MenuUpdatePayload) => http.put<MenuNode>(`/menus/${id}`, payload),
  remove: (id: number) => http.delete<void>(`/menus/${id}`),
}
