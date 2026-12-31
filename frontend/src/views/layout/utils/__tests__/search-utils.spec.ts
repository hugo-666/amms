import { describe, it, expect } from 'vitest'
import { SEARCH_ENTRIES, buildSearchEntries, matchEntries } from '../search-utils'
import {
  MENU_NODES,
  collectMenuPaths,
  filterMenuNodes,
  findGroupByPath,
  findMenuIcon,
  findMenuTrail,
} from '../menu-data'

describe('search-utils', () => {
  it('empty query returns all entries', () => {
    expect(matchEntries(SEARCH_ENTRIES, '')).toBe(SEARCH_ENTRIES)
    expect(matchEntries(SEARCH_ENTRIES, '   ')).toBe(SEARCH_ENTRIES)
  })

  it('matches localized parent titles only through the injected translator', () => {
    const translate = (key: string) => ({ 'menu.system': 'Administration' })[key] ?? key
    expect(matchEntries(SEARCH_ENTRIES, 'administration')).toEqual([])
    const systemChildren = MENU_NODES.find((node) => node.key === 'system')?.children ?? []
    const directPaths = systemChildren
      .filter((child) => !child.children?.length && child.path)
      .map((child) => child.path as string)
    expect(matchEntries(SEARCH_ENTRIES, 'administration', translate).map((e) => e.path)).toEqual(
      directPaths
    )
  })

  it('matches by English alias', () => {
    const result = matchEntries(SEARCH_ENTRIES, 'plugin')
    expect(result.map((e) => e.path)).toEqual(['/project/plughub'])
  })

  it('matches by pinyin initials (first-letter matching)', () => {
    const result = matchEntries(SEARCH_ENTRIES, 'zhgl')
    expect(result.map((e) => e.path)).toEqual(['/system/account'])
  })

  it('matches by multi-word initials', () => {
    // keywords "gzt workbench dashboard" -> initials "gwd"
    const result = matchEntries(SEARCH_ENTRIES, 'gwd')
    expect(result.map((e) => e.path)).toEqual(['/workbench'])
  })

  it('returns empty for no match', () => {
    expect(matchEntries(SEARCH_ENTRIES, 'xyz-not-exist')).toEqual([])
  })

  it('derives entries from the menu tree (single source of truth)', () => {
    expect(SEARCH_ENTRIES.map((e) => e.path)).toEqual(collectMenuPaths(MENU_NODES))
    expect(SEARCH_ENTRIES.every((e) => e.title.startsWith('menu.'))).toBe(true)
    const collectParents = (nodes: typeof MENU_NODES, parent?: string): string[] =>
      nodes.flatMap((node) =>
        node.children?.length
          ? collectParents(node.children, `menu.${node.key}`)
          : parent
            ? [parent]
            : []
      )
    expect(SEARCH_ENTRIES.filter((e) => e.parent).map((e) => e.parent)).toEqual(
      collectParents(MENU_NODES)
    )
  })

  it('hides entries of disabled modules from search', () => {
    const nodes = filterMenuNodes(MENU_NODES, (key) => key !== 'systemManagement')
    const entries = buildSearchEntries(nodes)
    expect(entries.some((e) => e.path.startsWith('/system/'))).toBe(false)
    expect(matchEntries(entries, 'jsgl')).toEqual([])
    expect(entries.some((e) => e.path === '/workbench')).toBe(true)
  })
})

describe('filterMenuNodes', () => {
  it('keeps the tree unchanged when all modules are enabled', () => {
    expect(filterMenuNodes(MENU_NODES)).toEqual(MENU_NODES)
  })

  it('drops a disabled group together with all of its children', () => {
    const nodes = filterMenuNodes(MENU_NODES, (key) => key !== 'marketplace')
    expect(nodes.some((n) => n.key === 'market')).toBe(false)
    expect(collectMenuPaths(nodes)).not.toContain('/project/plughub')
    expect(findGroupByPath('/project/plughub', nodes)).toBeNull()
  })

  it('removes groups that end up without children', () => {
    const tree = [
      {
        key: 'group',
        title: 'Group',
        icon: 'Info',
        children: [
          { key: 'a', title: 'A', icon: 'Info', path: '/a', module: 'someModule' },
        ],
      },
    ]
    expect(filterMenuNodes(tree, () => false)).toEqual([])
  })
})

describe('findMenuTrail', () => {
  it('returns the full three-level chain for nested log routes', () => {
    expect(findMenuTrail('/system/log/operation').map((node) => node.i18nKey)).toEqual([
      'system',
      'log',
      'operationLog',
    ])
    expect(findMenuTrail('/system/log/login').map((node) => node.i18nKey)).toEqual([
      'system',
      'log',
      'loginLog',
    ])
  })

  it('returns root-to-leaf titles for two-level routes', () => {
    expect(findMenuTrail('/system/workflow').map((node) => node.i18nKey)).toEqual([
      'system',
      'workflow',
    ])
    expect(findMenuTrail('/workbench').map((node) => node.i18nKey)).toEqual(['workbench'])
  })

  it('returns an empty trail for unknown paths', () => {
    expect(findMenuTrail('/does-not-exist')).toEqual([])
  })
})

describe('findMenuIcon', () => {
  it('resolves the leaf icon for tabs so they match the sidebar', () => {
    expect(findMenuIcon('/workbench')).toBe('LayoutDashboard')
    expect(findMenuIcon('/system/page')).toBe('LayoutGrid')
    expect(findMenuIcon('/system/role')).toBe('Shield')
    expect(findMenuIcon('/system/company')).toBe('Building2')
    expect(findMenuIcon('/system/workflow')).toBe('Workflow')
    expect(findMenuIcon('/system/log/operation')).toBe('ClipboardList')
  })

  it('returns null for unregistered routes', () => {
    expect(findMenuIcon('/does-not-exist')).toBeNull()
  })
})
