import { computed, type ComputedRef } from 'vue'
import { useModulesStore } from '@/stores/modules'
import { MENU_NODES, filterMenuNodes, type MenuNode } from '@/views/layout/utils/menu-data'

/** Menu tree filtered by the modules that are currently enabled. */
export function useVisibleMenuNodes(): ComputedRef<MenuNode[]> {
  const modulesStore = useModulesStore()
  return computed(() =>
    filterMenuNodes(MENU_NODES, (moduleKey) => modulesStore.enabled(moduleKey))
  )
}
