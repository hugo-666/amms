import { http } from '@/utils/request'
import type { MenuItemDto } from '@/types/menu'

export const menusApi = {
  /** Fetch the current user's menu tree (backend-driven navigation). */
  tree: () => http.get<MenuItemDto[]>('/menus'),
}
