import { computed, type ComputedRef } from 'vue'
import { useModulesStore } from '@/stores/modules'
import { usePermissionStore } from '@/stores/permission'
import { useMenuStore } from '@/stores/menu'
import { MENU_NODES, filterMenuNodes, type MenuNode } from '@/views/layout/utils/menu-data'

/** Menu tree from the backend (or static fallback), filtered by enabled modules and permissions. */
export function useVisibleMenuNodes(): ComputedRef<MenuNode[]> {
  const modulesStore = useModulesStore()
  const permissionStore = usePermissionStore()
  const menuStore = useMenuStore()
  return computed(() =>
    filterMenuNodes(
      menuStore.nodes.length ? menuStore.nodes : MENU_NODES,
      (moduleKey) => modulesStore.enabled(moduleKey),
      (node) => permissionStore.canAccess(node)
    )
  )
}
