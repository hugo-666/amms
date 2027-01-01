import { describe, expect, it } from 'vitest'
import { icons } from '@/icons'
import { getPlugin, listPlugins, resolvePluginProps } from '../registry'
import type { PluginKey } from '../types'

const EXPECTED_KEYS: PluginKey[] = ['search', 'table', 'treeTable', 'flow', 'form', 'tree']

describe('plugin registry', () => {
  it('registers the six built-in plugins in display order', () => {
    const plugins = listPlugins()
    expect(plugins.map((plugin) => plugin.key)).toEqual(EXPECTED_KEYS)

    for (const plugin of plugins) {
      expect(plugin.name).toMatch(/^plugin\.names\./)
      expect(plugin.description).toMatch(/^plugin\.descriptions\./)
      expect(plugin.version).toBeTruthy()
      expect(plugin.span).toBeGreaterThan(0)
      expect(plugin.component).toBeDefined()
      expect(plugin.settings.length).toBeGreaterThan(0)
      expect(Object.keys(plugin.defaultProps).length).toBeGreaterThan(0)
      for (const setting of plugin.settings) {
        expect(setting.key).toMatch(/^[a-zA-Z0-9_]+$/)
        expect(setting.label).toMatch(/^plugin\.settings\./)
        expect(plugin.defaultProps).toHaveProperty(setting.key)
      }
      for (const value of Object.values(plugin.defaultProps)) {
        if (typeof value === 'string') expect(value).not.toMatch(/[\u4e00-\u9fa5]/)
      }
    }
  })

  it('uses globally registered icons so <component :is> can resolve them', () => {
    for (const plugin of listPlugins()) {
      expect(icons).toHaveProperty(plugin.icon)
    }
  })

  it('exposes settings that match default props', () => {
    const table = getPlugin('table')
    expect(table).toBeDefined()
    const settingKeys = table!.settings.map((setting) => setting.key)
    expect(settingKeys).toContain('columns')
    expect(settingKeys).toContain('showSelection')
    expect(settingKeys).toContain('useSearch')
    // every table feature is opt-in unless explicitly enabled by page settings
    expect(table!.defaultProps).toMatchObject({
      showSelection: false,
      showIndex: false,
      paginate: false,
      useSearch: false,
      pageSize: 10,
    })
  })

  it('returns undefined for an unknown key and resolves merged props', () => {
    expect(getPlugin('nope' as PluginKey)).toBeUndefined()

    const merged = resolvePluginProps('search', { maxVisible: 5, extra: true })
    expect(merged).toMatchObject({ maxVisible: 5, collapsible: true, extra: true })

    const defaults = resolvePluginProps('table')
    expect(defaults).toMatchObject({ page: 1, pageSize: 10, paginate: false })
    expect(resolvePluginProps('table', { paginate: true, useSearch: true })).toMatchObject({
      paginate: true,
      useSearch: true,
    })
  })
})
