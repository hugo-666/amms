import { beforeEach, describe, expect, it } from 'vitest'
import type { MenuNode } from '@/types/page-config'
import {
  mockMenuAll,
  mockMenuCreate,
  mockMenuDelete,
  mockMenuTree,
  mockMenuUpdate,
  mockComponentCreate,
  mockComponentDelete,
  mockModuleCreate,
  mockModuleDelete,
  mockModuleList,
  mockModulePublish,
  mockSubscribe,
  mockUnsubscribe,
  mockPageList,
  mockPagePublish,
  mockPageRollback,
  mockPageRuntime,
  mockPageSaveDraft,
  mockPageVersions,
  mockPresetCreate,
  mockPresetDelete,
  mockPresetList,
} from '../mock-page-config'

describe('mock page configuration', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('seeds static menus, pages and three table presets', async () => {
    const tree = await mockMenuTree()
    const pages = await mockPageList()
    const presets = await mockPresetList('table')
    expect(tree.find((node) => node.code === 'system')?.children?.map((n) => n.code)).toContain('user')
    expect(
      tree.find((node) => node.code === 'system')?.children?.find((n) => n.code === 'page')?.permission,
    ).toBe('system:page:design')
    expect(pages.some((page) => page.builtin && page.renderMode === 'static')).toBe(true)
    expect(presets).toHaveLength(3)
    expect(presets.every((preset) => preset.builtin)).toBe(true)
  })

  it('seeds the permission menu and merges it into stale storage', async () => {
    const tree = await mockMenuTree()
    const system = tree.find((node) => node.code === 'system')!
    expect(system.children!.map((node) => node.code)).toEqual([
      'user', 'role', 'menu', 'permission', 'department', 'company',
      'dictionary', 'workflow', 'job', 'page', 'log',
    ])
    const permission = system.children!.find((node) => node.code === 'permission')!
    expect(permission).toMatchObject({
      path: '/system/permission',
      permission: 'system:permission:list',
      icon: 'KeyRound',
      i18nKey: 'permission',
      builtin: true,
    })
    expect((await mockPageList()).some((page) => page.code === 'permission' && page.builtin)).toBe(true)

    // Older localStorage without the permission menu/page receives it on next load,
    // including the old sort numbering of its following siblings.
    const state = JSON.parse(localStorage.getItem('amms-mock-page-config')!) as {
      menus: Array<{ code: string; sort: number }>
      pages: Array<{ code: string }>
    }
    state.menus = state.menus.filter((item) => item.code !== 'permission')
    state.menus.forEach((item) => {
      if (['department', 'company', 'dictionary', 'workflow', 'job', 'page', 'log'].includes(item.code)) item.sort -= 1
    })
    state.pages = state.pages.filter((item) => item.code !== 'permission')
    localStorage.setItem('amms-mock-page-config', JSON.stringify(state))

    const reconciled = await mockMenuTree()
    expect(reconciled.find((node) => node.code === 'system')!.children!.map((node) => node.code)).toEqual([
      'user', 'role', 'menu', 'permission', 'department', 'company',
      'dictionary', 'workflow', 'job', 'page', 'log',
    ])
    expect((await mockPageList()).some((page) => page.code === 'permission')).toBe(true)
  })

  it('seeds button permission nodes that stay out of the navigation tree', async () => {
    // 导航树（menuTree）只含 M/C 节点，F 按钮与隐藏目录不出现
    const tree = await mockMenuTree()
    expect(JSON.stringify(tree)).not.toContain('btn-')
    expect(tree.some((node) => node.code === 'reserved')).toBe(false)

    // menuAll 保留完整资源树：用户管理挂 3 个按钮码，预留目录收纳 4 个待宿主码
    const all = await mockMenuAll()
    const user = all.find((node) => node.code === 'system')!.children!.find((n) => n.code === 'user')!
    expect(user.menuType).toBe('C')
    expect(user.children!.map((n) => [n.menuType, n.permission])).toEqual([
      ['F', 'system:user:create'],
      ['F', 'system:user:update'],
      ['F', 'system:user:delete'],
    ])
    const reserved = all.find((node) => node.code === 'reserved')!
    expect(reserved.visible).toBe(0)
    expect(reserved.children!.map((n) => n.permission)).toEqual([
      'maintenance:workorder:list',
      'maintenance:approval:list',
      'mro:release:list',
      'mro:stock:list',
    ])

    // 旧 localStorage 缓存也能补齐 V10 按钮节点
    const state = JSON.parse(localStorage.getItem('amms-mock-page-config')!) as {
      menus: Array<{ code: string }>
    }
    state.menus = state.menus.filter((item) => !item.code.startsWith('btn-') && item.code !== 'reserved')
    localStorage.setItem('amms-mock-page-config', JSON.stringify(state))
    const reconciled = await mockMenuAll()
    expect(reconciled.find((node) => node.code === 'reserved')!.children!.map((n) => n.permission)).toEqual([
      'maintenance:workorder:list',
      'maintenance:approval:list',
      'mro:release:list',
      'mro:stock:list',
    ])
    expect(JSON.stringify(reconciled)).toContain('btn-system-user-create')
  })

  it('rebuilds builtin entries from the seed when the cache version is outdated', async () => {
    // Simulate a cache written by an intermediate release: builtin F rows saved
    // with visible=1 and without menuType leaked into nav and rendered as C nodes
    // (menu-access tag + raw names) in the role authorization tree.
    await mockMenuCreate({ code: 'qa_work_order', name: 'Work Orders', parentId: null, sort: 99 })
    await mockMenuAll()
    const state = JSON.parse(localStorage.getItem('amms-mock-page-config')!) as {
      version?: number
      menus: Array<Record<string, unknown>>
    }
    delete state.version
    state.menus.forEach((menu) => {
      if (menu.builtin && (menu.code.startsWith('btn-') || menu.code === 'reserved')) {
        menu.visible = 1
        delete menu.menuType
      }
    })
    localStorage.setItem('amms-mock-page-config', JSON.stringify(state))

    // User-created entry survives the migration; builtins come back canonical.
    const tree = await mockMenuTree()
    expect(tree.some((node) => node.code === 'qa_work_order' && !node.builtin)).toBe(true)
    expect(JSON.stringify(tree)).not.toContain('btn-')
    const all = await mockMenuAll()
    const findNode = (nodes: MenuNode[], code: string): MenuNode | null => {
      for (const node of nodes) {
        if (node.code === code) return node
        const nested = node.children?.length ? findNode(node.children, code) : null
        if (nested) return nested
      }
      return null
    }
    const menuNode = findNode(all, 'menu')!
    expect(menuNode.permission).toBe('system:menu:update')
    const btnList = findNode(all, 'btn-system-menu-list')!
    expect(btnList).toMatchObject({ menuType: 'F', visible: 0, permission: 'system:menu:list' })
    expect(btnList.parentId).toBe(menuNode.id)
    // The migrated state is persisted with the current version stamp.
    const migrated = JSON.parse(localStorage.getItem('amms-mock-page-config')!) as { version: number }
    expect(migrated.version).toBeGreaterThan(1)
  })

  it('creates a linked placeholder page and runs draft/publish/rollback lifecycle', async () => {
    const menu = await mockMenuCreate({
      code: 'qa_work_order', name: 'Work Orders', parentId: null, sort: 99,
    })
    const page = (await mockPageList()).find((item) => item.id === menu.pageId)!
    expect(menu.path).toBe('/p/qa_work_order')
    expect(page.renderMode).toBe('placeholder')

    await expect(mockPageRuntime('qa_work_order')).rejects.toMatchObject({ code: 42007 })

    const v1 = JSON.stringify({ items: [{ key: 'table', rules: { showIndex: true } }] })
    await mockPageSaveDraft(page.id, v1)
    expect((await mockPageList()).find((item) => item.id === page.id)?.status).toBe('draft')
    await expect(mockPageRuntime('qa_work_order')).rejects.toMatchObject({ code: 42007 })

    await mockPagePublish(page.id, 'Release v1')
    expect((await mockPageRuntime('qa_work_order')).layoutJson).toBe(v1)
    expect(await mockPageVersions(page.id)).toHaveLength(1)

    const v2 = JSON.stringify({ items: [{ key: 'table', rules: { striped: true } }] })
    await mockPageSaveDraft(page.id, v2)
    expect((await mockPageRuntime('qa_work_order')).layoutJson).toBe(v1)

    await mockPagePublish(page.id)
    await mockPageRollback(page.id, 1)
    expect((await mockPageRuntime('qa_work_order')).layoutJson).toBe(v1)
    expect((await mockPageVersions(page.id))[0].status).toBe('rolled_back')

    await mockMenuDelete(menu.id)
    expect((await mockMenuAll()).some((item) => item.code === 'qa_work_order')).toBe(false)
  })

  it('protects built-in menus and presets while allowing permission updates', async () => {
    await expect(mockMenuDelete(3)).rejects.toMatchObject({ code: 42003 })
    await expect(mockPresetDelete(1)).rejects.toMatchObject({ code: 42009 })
    const updated = await mockMenuUpdate(3, {
      name: 'User Management', parentId: 2, permission: 'system:role:list',
    })
    expect(updated.permission).toBe('system:role:list')

    const created = await mockPresetCreate({
      pluginKey: 'table', name: 'QA Preset', configJson: '{"bordered":true}',
    })
    expect(created.builtin).toBe(false)
    await mockPresetDelete(created.id)
    expect((await mockPresetList('table')).some((preset) => preset.name === 'QA Preset')).toBe(false)
  })

  it('subscribes selected sub-components and locks generated menus', async () => {
    const modules = await mockModuleList()
    expect(modules).toHaveLength(2)
    const maintenance = modules.find((m) => m.code === 'maintenance')!
    const [compA, compB] = maintenance.components

    await mockSubscribe({ moduleId: maintenance.id, componentIds: [compA.id] })

    const tree = await mockMenuTree()
    expect(tree.some((node) => node.code === 'mod_maintenance')).toBe(true)
    expect(JSON.stringify(tree)).toContain('/p/work_order_list')
    expect(JSON.stringify(tree)).not.toContain('/p/work_order_approval')
    expect((await mockPageRuntime('work_order_list')).status).toBe('published')

    const all = await mockMenuAll()
    const findFlat = (nodes: typeof all): (typeof all)[number] | undefined => {
      for (const node of nodes) {
        if (node.code === 'work_order_list') return node
        const nested = node.children && findFlat(node.children)
        if (nested) return nested
      }
      return undefined
    }
    const generated = findFlat(all)!
    expect(generated.source).toBe('module')
    await expect(mockMenuUpdate(generated.id, { name: 'Hijacked', parentId: null }))
      .rejects.toMatchObject({ code: 43011 })
    await expect(mockMenuDelete(generated.id)).rejects.toMatchObject({ code: 43011 })
    await expect(mockComponentDelete(compA.id)).rejects.toMatchObject({ code: 43009 })

    await mockSubscribe({ moduleId: maintenance.id, componentIds: [compB.id] })
    expect(JSON.stringify(await mockMenuTree())).toContain('/p/work_order_approval')
    expect(JSON.stringify(await mockMenuTree())).not.toContain('/p/work_order_list')
    await expect(mockPageRuntime('work_order_list')).rejects.toMatchObject({ code: 42007 })

    await mockUnsubscribe(maintenance.id)
    expect(JSON.stringify(await mockMenuTree())).not.toContain('mod_maintenance')
    expect((await mockModuleList()).find((m) => m.id === maintenance.id)!.subscribed).toBe(false)
  })

  it('builds, publishes and deletes a custom module with sub-components', async () => {
    const module = await mockModuleCreate({ code: 'qa_module', name: 'QA Module', icon: 'Package' })
    expect(module.status).toBe('draft')
    await expect(mockModulePublish(module.id)).rejects.toMatchObject({ code: 43008 })

    const component = await mockComponentCreate(module.id, {
      code: 'qa_component', name: 'QA Component', pageCode: 'qa_component_page',
      permission: 'system:page:list', layoutJson: '{"bordered":true}', sort: 1,
    })
    expect(component.layoutJson).toBe('{"bordered":true}')
    const published = await mockModulePublish(module.id)
    expect(published.status).toBe('published')
    expect(published.version).toBe(1)

    await mockSubscribe({ moduleId: module.id, componentIds: [component.id] })
    await expect(mockModuleDelete(module.id)).rejects.toMatchObject({ code: 43004 })
    await mockUnsubscribe(module.id)
    await mockModuleDelete(module.id)
    expect((await mockModuleList()).some((item) => item.code === 'qa_module')).toBe(false)
  })
})
