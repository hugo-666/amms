import { describe, expect, it } from 'vitest'
import {
  applyRulesToBuilder,
  buildTableRules,
  createBuilderState,
  emptyFeatures,
  formatRulesCode,
  parseRulesCode,
  TABLE_FEATURE_KEYS,
} from '../table-builder'
import type { BuilderColumn } from '../table-builder'

const baseColumns: BuilderColumn[] = [
  { prop: 'name', label: 'Name', visible: true, sortable: true, editable: true, editType: 'input' },
  { prop: 'category', label: 'Category', visible: true, filterable: true, sortable: true },
  { prop: 'price', label: 'Price', visible: false, sortable: true, editable: true, editType: 'number' },
]

describe('table-builder', () => {
  it('defaults to opt-in: no features enabled, no search card or search fields in rules', () => {
    const state = createBuilderState(baseColumns, 'empty')
    expect(Object.values(emptyFeatures()).every((value) => value === false)).toBe(true)
    const rules = buildTableRules(state)
    for (const key of TABLE_FEATURE_KEYS) expect(rules[key]).toBe(false)
    expect('search' in rules).toBe(false)
    expect('searchTarget' in rules).toBe(false)
    expect('fields' in rules).toBe(false)
  })

  it('outputs display rules for the single reusable table plugin', () => {
    const state = createBuilderState(baseColumns, 'default')
    const rules = buildTableRules(state, { title: 'Products' })
    expect(rules.title).toBe('Products')
    expect(rules.useSearch).toBe(true)
    expect(rules.columnOrder).toEqual(['__index__', 'name', 'category', 'price'])
    expect(rules.hiddenColumns).toEqual(['price'])
    expect(rules.columns[0]).toMatchObject({
      prop: 'name', sortable: true, editable: true, editType: 'input',
    })
    expect(rules.columns.some((column) => 'visible' in column)).toBe(false)
  })

  it('respects hidden columns and pinned sides', () => {
    const state = createBuilderState(baseColumns, 'default')
    state.columns[0].fixed = 'left'
    state.columns[2].visible = true
    state.columns[1].visible = false

    const rules = buildTableRules(state)
    expect(rules.hiddenColumns).toEqual(['category'])
    expect(rules.columns[0].fixed).toBe('left')
  })

  it('formats JSON rules and round-trips through parse/apply', () => {
    const state = createBuilderState(baseColumns, 'default')
    state.features.paginate = false
    state.columns[1].visible = false
    const rules = buildTableRules(state)

    const json = formatRulesCode(rules)
    expect(JSON.parse(json)).toEqual(rules)

    const parsed = parseRulesCode(json)
    expect(parsed).not.toBeNull()
    const restored = applyRulesToBuilder(parsed!, baseColumns)
    expect(restored.features.useSearch).toBe(true)
    expect(restored.features.paginate).toBe(false)
    expect(restored.columns.find((column) => column.prop === 'category')?.visible).toBe(false)
    expect(restored.columns.map((column) => column.prop)).toEqual(['name', 'category', 'price'])
  })

  it('rejects invalid rules code', () => {
    expect(parseRulesCode('not json')).toBeNull()
    expect(parseRulesCode('[]')).toBeNull()
    expect(parseRulesCode('{"unknown": 1}')).toBeNull()
  })
})
