// Backend-driven navigation tree. Falls back to the static catalog until loaded
// (and on request failure) so existing layouts and offline mock mode keep working.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { pageConfigService } from '@/services/page-config'
import type { MenuNode as ApiMenuNode } from '@/types/page-config'
import type { MenuNode } from '@/views/layout/utils/menu-data'

export function toNavNode(node: ApiMenuNode): MenuNode {
  return {
    key: node.code,
    title: node.name,
    i18nKey: node.i18nKey || undefined,
    icon: node.icon || 'Circle',
    path: node.path || undefined,
    module: node.module || undefined,
    permissions: node.permission ? [node.permission] : undefined,
    keywords: node.keywords || undefined,
    children: node.children?.length ? node.children.map(toNavNode) : undefined,
  }
}

/** Button (F) nodes are authorization resources only and must never reach the nav. */
function stripButtonNodes(nodes: ApiMenuNode[]): ApiMenuNode[] {
  const stripped = nodes
    .filter((node) => node.menuType !== 'F')
    .map((node) =>
      node.children?.length ? { ...node, children: stripButtonNodes(node.children) } : node,
    )
  // Directories that lose their last child (e.g. the hidden "reserved" dir) would
  // render as dead nav entries: drop childless nodes without a route path.
  return stripped.filter((node) => node.path || node.children?.length)
}

export const useMenuStore = defineStore('menu', () => {
  const nodes = ref<MenuNode[]>([])
  const loaded = ref(false)

  async function load(): Promise<void> {
    try {
      const tree = await pageConfigService.menuTree()
      nodes.value = stripButtonNodes(tree).map(toNavNode)
    } catch {
      nodes.value = []
    } finally {
      loaded.value = true
    }
  }

  function reset(): void {
    nodes.value = []
    loaded.value = false
  }

  return { nodes, loaded, load, reset }
})
