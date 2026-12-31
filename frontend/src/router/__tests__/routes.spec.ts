import { describe, it, expect } from 'vitest'
import router from '../index'
import { collectMenuPaths, MENU_NODES } from '../../views/layout/utils/menu-data'
import { icons } from '@/icons'
import { MODULES } from '@/modules'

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

  it('every routed page except workbench and login is gated by a module', () => {
    const ungated = router
      .getRoutes()
      .filter((route) => route.meta.title && !route.meta.public && route.path !== '/workbench')
      .filter((route) => !route.meta.module)
      .map((route) => route.path)
    expect(ungated).toEqual([])
  })
})
