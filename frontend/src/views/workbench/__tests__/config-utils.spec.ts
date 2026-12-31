import { describe, it, expect } from 'vitest'
import {
  DENSITY_GAP,
  parseSavedConfig,
  reorderKeys,
  type WorkbenchConfig,
} from '../config-utils'

const defaults: WorkbenchConfig = {
  mode: 'light',
  density: 'normal',
  background: '#f5f7fa',
  columns: 2,
  widgetSizes: {},
}

describe('DENSITY_GAP', () => {
  it('maps density to gap ascending', () => {
    expect(DENSITY_GAP.compact).toBeLessThan(DENSITY_GAP.normal)
    expect(DENSITY_GAP.normal).toBeLessThan(DENSITY_GAP.loose)
  })
})

describe('parseSavedConfig', () => {
  it('returns defaults with empty sizes when no data', () => {
    expect(parseSavedConfig(null, defaults)).toEqual({ ...defaults, widgetSizes: {} })
  })

  it('merges saved values and keeps widgetSizes', () => {
    const raw = JSON.stringify({ density: 'loose', widgetSizes: { todo: { span: 2, minHeight: 300 } } })
    const result = parseSavedConfig(raw, defaults)
    expect(result.density).toBe('loose')
    expect(result.widgetSizes.todo).toEqual({ span: 2, minHeight: 300 })
    expect(result.columns).toBe(2)
  })

  it('falls back on malformed JSON or wrong root type', () => {
    expect(parseSavedConfig('{bad', defaults)).toEqual({ ...defaults, widgetSizes: {} })
    expect(parseSavedConfig('[]', defaults)).toEqual({ ...defaults, widgetSizes: {} })
  })

  it('sanitizes invalid widgetSizes', () => {
    const result = parseSavedConfig(JSON.stringify({ widgetSizes: [] }), defaults)
    expect(result.widgetSizes).toEqual({})
  })
})

describe('reorderKeys', () => {
  const keys = ['a', 'b', 'c', 'd']

  it('moves an item to the target position', () => {
    expect(reorderKeys(keys, 'a', 'c')).toEqual(['b', 'c', 'a', 'd'])
    expect(reorderKeys(keys, 'd', 'a')).toEqual(['d', 'a', 'b', 'c'])
  })

  it('is a no-op for missing or same keys', () => {
    expect(reorderKeys(keys, 'a', 'a')).toEqual(keys)
    expect(reorderKeys(keys, 'x', 'a')).toEqual(keys)
    expect(reorderKeys(keys, '', 'a')).toEqual(keys)
  })

  it('does not mutate the input array', () => {
    const copy = [...keys]
    reorderKeys(keys, 'a', 'd')
    expect(keys).toEqual(copy)
  })
})
