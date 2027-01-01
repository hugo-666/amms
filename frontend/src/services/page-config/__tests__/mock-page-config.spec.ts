import { beforeEach, describe, expect, it } from 'vitest'
import {
  mockMenuAll,
  mockMenuCreate,
  mockMenuDelete,
  mockMenuTree,
  mockMenuUpdate,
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
})
