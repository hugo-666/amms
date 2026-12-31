export interface TabItem {
  path: string
  title: string
  pinned: boolean
}

export interface TabResult {
  tabs: TabItem[]
  navigateTo: string | null
}

export const createInitialTabs = (): TabItem[] => [
  { path: '/workbench', title: 'menu.workbench', pinned: true },
]

// Visiting a route adds a tab only if it is not present already.
export function addTab(tabs: TabItem[], path: string, title: string): TabItem[] {
  if (path === '/login' || tabs.some((t) => t.path === path)) return tabs
  return [...tabs, { path, title, pinned: false }]
}

// Closes a tab and returns the next path to navigate to when the active tab was closed.
// Returns null when no navigation is needed (closing an inactive tab, or a pinned tab).
export function removeTab(tabs: TabItem[], path: string, activePath: string): TabResult {
  const index = tabs.findIndex((t) => t.path === path)
  if (index < 0 || tabs[index].pinned) return { tabs, navigateTo: null }
  const next = tabs.filter((t) => t.path !== path)
  const navigateTo = path === activePath
    ? (next[index] || next[index - 1] || next[0])?.path ?? null
    : null
  return { tabs: next, navigateTo }
}

// Pin state is a pure toggle; navigation is never affected by pinning.
export function togglePin(tabs: TabItem[], path: string): TabItem[] {
  return tabs.map((t) => (t.path === path ? { ...t, pinned: !t.pinned } : t))
}

// Batch close helpers keep pinned tabs and always keep the tab at `path` (the anchor).
// The active tab is the anchor, so no navigation is needed after these operations.
export function closeLeftTabs(tabs: TabItem[], path: string): TabItem[] {
  const index = tabs.findIndex((t) => t.path === path)
  if (index < 0) return tabs
  return tabs.filter((t, i) => i >= index || t.pinned)
}

export function closeRightTabs(tabs: TabItem[], path: string): TabItem[] {
  const index = tabs.findIndex((t) => t.path === path)
  if (index < 0) return tabs
  return tabs.filter((t, i) => i <= index || t.pinned)
}

export function closeOtherTabs(tabs: TabItem[], path: string): TabItem[] {
  return tabs.filter((t) => t.path === path || t.pinned)
}

export function closeAllTabs(tabs: TabItem[]): TabResult {
  const next = tabs.filter((t) => t.pinned)
  return { tabs: next, navigateTo: next[0]?.path ?? null }
}
