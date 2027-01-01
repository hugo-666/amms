import { describe, it, expect } from 'vitest'
import router from '../index'
import { collectMenuPaths, filterMenuNodes, MENU_NODES } from '../../views/layout/utils/menu-data'
import { icons } from '@/icons'
import { MODULES } from '@/modules'
import { PERMISSIONS } from '@/config/permissions'

// Menu paths are derived from menu-data.ts to prevent drift from the real menu.
const menuPaths = collectMenuPaths()

describe('Sidebar menu routes', () => {
  it('extracted menu paths are not empty', () => {
    expect(menuPaths.length).toBeGreaterThan(0)
  })

  it.each(menuPaths)('%s resolves to a named page', (path) => {
    const resolved = router.resolve(path)
    expect(resolved.matched.length).toBeGreaterThan(0)
    expect(resolved.name).toBeTruthy()
  })

  it('unknown path falls back to workbench', () => {
    const catchAll = router.getRoutes().find((r) => r.path === '/:pathMatch(.*)*')
    expect(catchAll?.redirect).toBe('/workbench')
  })
})

describe('Menu icons are globally registered', () => {
  // <component :is="node.icon"> depends on global registration; a missing entry leaves blank icons.
  const flattenIcons = (nodes: typeof MENU_NODES): string[] =>
    nodes.flatMap((node) => [node.icon, ...flattenIcons(node.children ?? [])])
  const allIcons = flattenIcons(MENU_NODES)

  it.each([...new Set(allIcons)])('%s is registered in the icon registry', (icon) => {
    expect(icons).toHaveProperty(icon)
    expect((icons as Record<string, unknown>)[icon]).toBeTruthy()
  })
})

describe('Route module gating', () => {
  it('every module-gated menu path carries the same module on its route', () => {
    const collectGated = (nodes: typeof MENU_NODES, module?: string): { path: string; module: string }[] =>
      nodes.flatMap((node) => {
        const activeModule = node.module ?? module
        if (node.children?.length) return collectGated(node.children, activeModule)
        return activeModule && node.path ? [{ path: node.path, module: activeModule }] : []
      })
    const gated = collectGated(MENU_NODES)
    expect(gated.length).toBeGreaterThan(0)
    for (const item of gated) {
      expect(router.resolve(item.path).meta.module).toBe(item.module)
    }
  })

  it('route module keys all exist in the module catalog', () => {
    const keys = new Set(MODULES.map((m) => m.key))
    for (const route of router.getRoutes()) {
      const moduleKey = route.meta.module as string | undefined
      if (moduleKey) expect(keys.has(moduleKey)).toBe(true)
    }
  })

  it('module routes declared in the catalog resolve to that module', () => {
    for (const mod of MODULES) {
      for (const path of mod.routes ?? []) {
        expect(router.resolve(path).matched.length).toBeGreaterThan(0)
        expect(router.resolve(path).meta.module).toBe(mod.key)
      }
    }
  })

  it('workbench and login are never module-gated', () => {
    expect(router.resolve('/workbench').meta.module).toBeUndefined()
    expect(router.resolve('/login').meta.module).toBeUndefined()
  })

  it('every routed page except workbench, login and 403 is gated by a module', () => {
    const ungated = router
      .getRoutes()
      .filter((route) => route.meta.title && !route.meta.public && route.path !== '/workbench')
      .filter((route) => route.name !== 'Forbidden' && route.name !== 'DynamicPage')
      .filter((route) => !route.meta.module)
      .map((route) => route.path)
    expect(ungated).toEqual([])
  })
})

describe('Route permission gating', () => {
  it('every permission declared on routes exists in the permission catalog', () => {
    const codes = new Set<string>(Object.values(PERMISSIONS))
    for (const route of router.getRoutes()) {
      const declared = route.meta.permissions
      if (!declared) continue
      expect(declared.length).toBeGreaterThan(0)
      for (const code of declared) expect(codes.has(code)).toBe(true)
    }
  })

  it('menu leaf permissions match the route meta of the same path', () => {
    const leaves = (nodes: typeof MENU_NODES): typeof MENU_NODES =>
      nodes.flatMap((node) => (node.children?.length ? leaves(node.children) : [node]))
    for (const leaf of leaves(MENU_NODES)) {
      if (!leaf.path) continue
      expect(router.resolve(leaf.path).meta.permissions).toEqual(leaf.permissions)
    }
  })

  it('every system and project route requires a permission', () => {
    const unprotected = router
      .getRoutes()
      .filter((route) => /^\/(system|project)\//.test(route.path) && !route.redirect)
      .filter((route) => !route.meta.permissions?.length)
      .map((route) => route.path)
    expect(unprotected).toEqual([])
  })

  it('workbench, login and 403 carry no permission requirement', () => {
    expect(router.resolve('/workbench').meta.permissions).toBeUndefined()
    expect(router.resolve('/login').meta.permissions).toBeUndefined()
    expect(router.resolve('/403').meta.permissions).toBeUndefined()
  })
})

describe('Menu permission filtering', () => {
  it('drops nodes the session cannot access and prunes empty groups', () => {
    const visible = filterMenuNodes(
      MENU_NODES,
      () => true,
      (node) => !node.permissions || node.permissions.includes('system:user:list')
    )
    const keys = visible.map((node) => node.key)
    expect(keys).toContain('workbench')
    expect(keys).toContain('system')
    expect(keys).not.toContain('market')
    const system = visible.find((node) => node.key === 'system')
    expect(system?.children?.map((node) => node.key)).toEqual(['user'])
  })

  it('hides every permission-gated group when nothing is granted', () => {
    const visible = filterMenuNodes(MENU_NODES, () => true, (node) => !node.permissions)
    expect(visible.map((node) => node.key)).toEqual(['workbench', 'about'])
  })
})
