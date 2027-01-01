import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useMenuStore } from '../menu'
import type { MenuNode as ApiMenuNode } from '@/types/page-config'

const pageConfigMock = vi.hoisted(() => ({
  menuTree: vi.fn(),
}))

vi.mock('@/services/page-config', () => ({ pageConfigService: pageConfigMock }))

/** API tree that wrongly leaks V10 button (F) rows, e.g. from a stale backend or mock cache. */
const LEAKY_TREE: ApiMenuNode[] = [
  {
    id: 1, parentId: null, code: 'system', name: 'System', i18nKey: 'system', icon: 'Settings',
    path: null, module: 'system', permission: null, keywords: null, sort: 1, builtin: true,
    menuType: 'M',
    children: [
      {
        id: 2, parentId: 1, code: 'user', name: 'User Management', i18nKey: 'user', icon: 'User',
        path: '/system/user', module: 'system', permission: 'system:user:list', keywords: null,
        sort: 1, builtin: true, menuType: 'C', children: null,
      },
      {
        id: 3, parentId: 1, code: 'btn-system-user-create', name: 'System user create', i18nKey: null,
        icon: null, path: null, module: 'system', permission: 'system:user:create', keywords: null,
        sort: 2, builtin: true, menuType: 'F', children: null,
      },
    ],
  },
  {
    id: 4, parentId: null, code: 'reserved', name: 'Reserved', i18nKey: 'reserved', icon: 'Archive',
    path: null, module: null, permission: null, keywords: null, sort: 99, builtin: true, menuType: 'M',
    children: [
      {
        id: 5, parentId: 4, code: 'btn-maintenance-approval-list', name: 'Maintenance approval list',
        i18nKey: null, icon: null, path: null, module: null, permission: 'maintenance:approval:list',
        keywords: null, sort: 1, builtin: true, menuType: 'F', children: null,
      },
    ],
  },
]

describe('menu store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('strips button (F) nodes from the navigation tree at any depth', async () => {
    pageConfigMock.menuTree.mockResolvedValue(LEAKY_TREE)
    const store = useMenuStore()
    await store.load()
    expect(JSON.stringify(store.nodes)).not.toContain('btn-')
    expect(store.nodes).toHaveLength(1)
    expect(store.nodes[0]!.key).toBe('system')
    expect(store.nodes[0]!.children!.map((node) => node.key)).toEqual(['user'])
    expect(store.loaded).toBe(true)
  })

  it('falls back to an empty tree when the menu request fails', async () => {
    pageConfigMock.menuTree.mockRejectedValue(new Error('offline'))
    const store = useMenuStore()
    await store.load()
    expect(store.nodes).toEqual([])
    expect(store.loaded).toBe(true)
  })
})
