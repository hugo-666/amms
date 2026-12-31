import { describe, it, expect } from 'vitest'
import {
  parseSavedHistory,
  parseSavedTabs,
  recordVisit,
  reorderTabs,
  trimTabs,
} from '../tab-prefs'
import { createInitialTabs, type TabItem } from '../tab-utils'

const tab = (path: string, pinned = false): TabItem => ({
  path,
  title: path,
  pinned,
})

describe('parseSavedTabs', () => {
  it('returns the defaults when nothing is stored', () => {
    const defaults = createInitialTabs()
    expect(parseSavedTabs(null, defaults)).toEqual(defaults)
  })

  it('returns the defaults for corrupted JSON', () => {
    expect(parseSavedTabs('{oops', [tab('/a')])).toEqual([tab('/a')])
  })

  it('returns the defaults when the payload is not an array', () => {
    expect(parseSavedTabs('{"a":1}', [tab('/a')])).toEqual([tab('/a')])
  })

  it('drops entries that do not match the TabItem shape', () => {
    const raw = JSON.stringify([{ path: '/a', title: 'A', pinned: false }, { path: 1 }, null])
    expect(parseSavedTabs(raw, [])).toEqual([{ path: '/a', title: 'A', pinned: false }])
  })

  it('falls back to the defaults when every entry is invalid', () => {
    expect(parseSavedTabs('[{"path":1}]', [tab('/a')])).toEqual([tab('/a')])
  })
})

describe('reorderTabs', () => {
  const tabs = [tab('/a'), tab('/b'), tab('/c')]

  it('moves a tab to a new position', () => {
    expect(reorderTabs(tabs, 0, 2).map((t) => t.path)).toEqual(['/b', '/c', '/a'])
  })

  it('does not mutate the input array', () => {
    const before = tabs.map((t) => t.path)
    reorderTabs(tabs, 0, 2)
    expect(tabs.map((t) => t.path)).toEqual(before)
  })

  it('ignores out-of-range indices', () => {
    expect(reorderTabs(tabs, -1, 1)).toBe(tabs)
    expect(reorderTabs(tabs, 0, 9)).toBe(tabs)
    expect(reorderTabs(tabs, 1, 1)).toBe(tabs)
  })
})

describe('trimTabs', () => {
  it('keeps every tab when the limit is disabled', () => {
    const tabs = [tab('/a'), tab('/b'), tab('/c')]
    expect(trimTabs(tabs, 0)).toBe(tabs)
  })

  it('removes the oldest non-pinned tabs first', () => {
    const tabs = [tab('/a', true), tab('/b'), tab('/c'), tab('/d')]
    expect(trimTabs(tabs, 2).map((t) => t.path)).toEqual(['/a', '/d'])
  })

  it('keeps the newest tabs when everything is unpinned', () => {
    const tabs = [tab('/a'), tab('/b'), tab('/c'), tab('/d')]
    expect(trimTabs(tabs, 2).map((t) => t.path)).toEqual(['/c', '/d'])
  })

  it('never removes pinned tabs even if the limit is tiny', () => {
    const tabs = [tab('/a', true), tab('/b', true), tab('/c')]
    expect(trimTabs(tabs, 1).map((t) => t.path)).toEqual(['/a', '/b'])
  })
})

describe('recordVisit', () => {
  it('puts the newest visit first', () => {
    const history = recordVisit([], '/a', 'A')
    expect(history[0].path).toBe('/a')
  })

  it('deduplicates by path', () => {
    const history = recordVisit(recordVisit([], '/a', 'A'), '/a', 'A again')
    expect(history.filter((item) => item.path === '/a')).toHaveLength(1)
  })

  it('caps the history length', () => {
    let history: ReturnType<typeof recordVisit> = []
    for (let i = 0; i < 30; i += 1) history = recordVisit(history, `/p${i}`, `P${i}`)
    expect(history.length).toBeLessThanOrEqual(20)
  })
})

describe('parseSavedHistory', () => {
  it('returns an empty list when nothing is stored', () => {
    expect(parseSavedHistory(null)).toEqual([])
  })

  it('returns an empty list for corrupted JSON', () => {
    expect(parseSavedHistory('{oops')).toEqual([])
  })

  it('drops entries that do not match the VisitedPage shape', () => {
    const raw = JSON.stringify([
      { path: '/a', title: 'A', visitedAt: 1 },
      { path: '/b' },
      { path: '/c', title: 'C', visitedAt: 'x' },
    ])
    expect(parseSavedHistory(raw)).toEqual([{ path: '/a', title: 'A', visitedAt: 1 }])
  })
})
