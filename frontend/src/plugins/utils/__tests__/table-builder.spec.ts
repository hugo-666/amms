import { describe, expect, it } from 'vitest'
import {
  applyLayoutToBuilder,
  buildTableLayout,
  createBuilderState,
  emptyFeatures,
  formatLayoutCode,
  formatLayoutVue,
  parseLayoutCode,
  TABLE_FEATURE_KEYS,
} from '../table-builder'
import type { BuilderColumn } from '../table-builder'
import type { SearchField } from '../../types'

const searchFields: SearchField[] = [
  { prop: 'category', label: 'Category', type: 'select' },
  { prop: 'productName', label: 'Product Name' },
  { prop: 'color', label: 'Color', type: 'select' },
]

const baseColumns: BuilderColumn[] = [
  { prop: 'name', label: 'Name', visible: true, sortable: true, editable: true, editType: 'input' },
  { prop: 'category', label: 'Category', visible: true, filterable: true, sortable: true },
  { prop: 'price', label: 'Price', visible: false, sortable: true, editable: true, editType: 'number' },
]

describe('table-builder', () => {
  it('defaults to opt-in: no features enabled, no search card generated', () => {
    const state = createBuilderState(searchFields, baseColumns, 'empty')
    expect(Object.values(emptyFeatures()).every((value) => value === false)).toBe(true)
    const layout = buildTableLayout(state)
    expect(layout).toHaveLength(1)
    expect(layout[0].key).toBe('table')
    const props = layout[0].props as Record<string, unknown>
    for (const key of TABLE_FEATURE_KEYS) expect(props[key]).toBe(false)
    expect(props.searchTarget).toBe('')
  })

  it('generates linked search + table instances with column flags and order', () => {
    const state = createBuilderState(searchFields, baseColumns, 'default')
    const layout = buildTableLayout(state, { title: 'Products' })
    expect(layout.map((item) => item.key)).toEqual(['search', 'table'])
    expect(layout[0].id).toBe('search-1')

    const searchProps = layout[0].props as Record<string, unknown>
    expect((searchProps.fields as SearchField[]).map((field) => field.prop)).toEqual([
      'category', 'productName', 'color',
    ])

    const tableProps = layout[1].props as Record<string, unknown>
    expect(tableProps.title).toBe('Products')
    expect(tableProps.useSearch).toBe(true)
    expect(tableProps.searchTarget).toBe('search-1')
    expect(tableProps.columnOrder).toEqual(['__index__', 'name', 'category', 'price'])
    expect(tableProps.hiddenColumns).toEqual(['price'])
    expect((tableProps.columns as BuilderColumn[])[0]).toMatchObject({
      prop: 'name', sortable: true, editable: true, editType: 'input',
    })
  })

  it('drops the search instance when useSearch is off or no search field is selected', () => {
    const state = createBuilderState(searchFields, baseColumns, 'default')
    state.features.useSearch = false
    expect(buildTableLayout(state).map((item) => item.key)).toEqual(['table'])

    state.features.useSearch = true
    state.searchSelected = []
    expect(buildTableLayout(state).map((item) => item.key)).toEqual(['table'])
  })

  it('respects hidden columns, pinned sides and subset search fields', () => {
    const state = createBuilderState(searchFields, baseColumns, 'default')
    state.searchSelected = ['category']
    state.columns[0].fixed = 'left'
    state.columns[2].visible = true
    state.columns[1].visible = false

    const layout = buildTableLayout(state)
    const searchProps = layout[0].props as Record<string, unknown>
    expect((searchProps.fields as SearchField[]).map((field) => field.prop)).toEqual(['category'])
    const tableProps = layout[1].props as Record<string, unknown>
    expect(tableProps.hiddenColumns).toEqual(['category'])
    expect((tableProps.columns as BuilderColumn[])[0].fixed).toBe('left')
    expect((tableProps.columns as BuilderColumn[]).some((column) => 'visible' in column)).toBe(false)
  })

  it('formats JSON and Vue snippets and round-trips through parse/apply', () => {
    const state = createBuilderState(searchFields, baseColumns, 'default')
    state.features.paginate = false
    state.searchSelected = ['color']
    state.columns[1].visible = false
    const layout = buildTableLayout(state)

    const json = formatLayoutCode(layout)
    expect(JSON.parse(json)).toEqual(layout)
    const vue = formatLayoutVue(layout)
    expect(vue).toContain("import { PluginRenderer } from '@/plugins'")
    expect(vue).toContain('const layout: PluginInstance[] =')

    const parsed = parseLayoutCode(json)
    expect(parsed).not.toBeNull()
    const restored = applyLayoutToBuilder(parsed!, searchFields, baseColumns)
    expect(restored).not.toBeNull()
    expect(restored!.features.useSearch).toBe(true)
    expect(restored!.features.paginate).toBe(false)
    expect(restored!.searchSelected).toEqual(['color'])
    expect(restored!.columns.find((column) => column.prop === 'category')?.visible).toBe(false)
    expect(restored!.columns.map((column) => column.prop)).toEqual(['name', 'category', 'price'])
  })

  it('rejects invalid layout code', () => {
    expect(parseLayoutCode('not json')).toBeNull()
    expect(parseLayoutCode('[]')).toBeNull()
    expect(parseLayoutCode('[{"id":"x","key":"unknown"}]')).toBeNull()
  })
})
