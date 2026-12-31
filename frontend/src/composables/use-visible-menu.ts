import { computed, type ComputedRef } from 'vue'
import { useModulesStore } from '@/stores/modules'
import { usePermissionStore } from '@/stores/permission'
import { MENU_NODES, filterMenuNodes, type MenuNode } from '@/views/layout/utils/menu-data'

/** Menu tree filtered by the modules that are enabled and the permissions of the session. */
export function useVisibleMenuNodes(): ComputedRef<MenuNode[]> {
  const modulesStore = useModulesStore()
  const permissionStore = usePermissionStore()
  return computed(() =>
    filterMenuNodes(
      MENU_NODES,
      (moduleKey) => modulesStore.enabled(moduleKey),
      (node) => permissionStore.canAccess(node)
    )
  )
}
