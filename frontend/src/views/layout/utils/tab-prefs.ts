// Pure logic for the tab bar: persistence parsing, drag reorder, limits and visit history.

import type { TabItem } from './tab-utils'

export interface VisitedPage {
  path: string
  title: string
  visitedAt: number
}

/** Parse persisted tabs; corrupted or invalid data falls back to the default tabs */
export function parseSavedTabs(raw: string | null, defaults: TabItem[]): TabItem[] {
  if (!raw) return [...defaults]
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...defaults]
    const valid = parsed.filter(
      (item): item is TabItem =>
        !!item &&
        typeof item === 'object' &&
        typeof item.path === 'string' &&
        typeof item.title === 'string' &&
        typeof item.pinned === 'boolean'
    )
    return valid.length ? valid : [...defaults]
  } catch {
    return [...defaults]
  }
}

/** Reorder tabs by drag direction and return a new array */
export function reorderTabs(tabs: TabItem[], fromIndex: number, toIndex: number): TabItem[] {
  if (fromIndex < 0 || fromIndex >= tabs.length) return tabs
  if (toIndex < 0 || toIndex >= tabs.length) return tabs
  if (fromIndex === toIndex) return tabs
  const next = [...tabs]
  const [moved] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, moved)
  return next
}

/** Drop the oldest unpinned tab when the maximum is exceeded */
export function trimTabs(tabs: TabItem[], maxTabs: number): TabItem[] {
  if (maxTabs <= 0 || tabs.length <= maxTabs) return tabs
  const next = [...tabs]
  while (next.length > maxTabs) {
    const index = next.findIndex((tab) => !tab.pinned)
    if (index < 0) break
    next.splice(index, 1)
  }
  return next
}

/** Record one visit and return a de-duplicated history (newest first) */
export function recordVisit(history: VisitedPage[], path: string, title: string): VisitedPage[] {
  const next: VisitedPage[] = [
    { path, title, visitedAt: Date.now() },
    ...history.filter((item) => item.path !== path),
  ]
  return next.slice(0, 20)
}

/** Parse the persisted visit history */
export function parseSavedHistory(raw: string | null): VisitedPage[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is VisitedPage =>
        !!item &&
        typeof item === 'object' &&
        typeof item.path === 'string' &&
        typeof item.title === 'string' &&
        typeof item.visitedAt === 'number'
    )
  } catch {
    return []
  }
}
