import { describe, it, expect } from 'vitest'
import {
  createInitialTabs,
  addTab,
  removeTab,
  togglePin,
  closeLeftTabs,
  closeRightTabs,
  closeOtherTabs,
  closeAllTabs,
  type TabItem,
} from '../tab-utils'

describe('tab-utils', () => {
  it('initial tabs contain only the pinned workbench', () => {
    const tabs = createInitialTabs()
    expect(tabs).toHaveLength(1)
    expect(tabs[0]).toEqual({ path: '/workbench', title: 'menu.workbench', pinned: true })
  })

  it('addTab appends a new non-pinned tab', () => {
    const tabs = createInitialTabs()
    const next = addTab(tabs, '/project/plughub', 'menu.plughub')
    expect(next).toHaveLength(2)
    expect(next[1]).toEqual({ path: '/project/plughub', title: 'menu.plughub', pinned: false })
  })

  it('addTab does not duplicate an existing tab', () => {
    const tabs: TabItem[] = [
      ...createInitialTabs(),
      { path: '/project/moduhub', title: 'menu.moduhub', pinned: false },
    ]
    const next = addTab(tabs, '/project/moduhub', 'menu.moduhub')
    expect(next).toBe(tabs)
    expect(next).toHaveLength(2)
  })

  it('addTab ignores the login route', () => {
    const tabs = createInitialTabs()
    expect(addTab(tabs, '/login', 'menu.login')).toBe(tabs)
  })

  it('removeTab refuses to close a pinned tab', () => {
    const tabs = createInitialTabs()
    const result = removeTab(tabs, '/workbench', '/workbench')
    expect(result.tabs).toBe(tabs)
    expect(result.navigateTo).toBeNull()
  })

  it('closing an inactive tab keeps the active route', () => {
    const tabs: TabItem[] = [
      ...createInitialTabs(),
      { path: '/project/plughub', title: 'menu.plughub', pinned: false },
    ]
    const result = removeTab(tabs, '/project/plughub', '/workbench')
    expect(result.tabs).toHaveLength(1)
    expect(result.navigateTo).toBeNull()
  })

  it('closing the active tab navigates to the next tab', () => {
    const tabs: TabItem[] = [
      ...createInitialTabs(),
      { path: '/system/role', title: 'menu.role', pinned: false },
      { path: '/about', title: 'menu.about', pinned: false },
    ]
    const result = removeTab(tabs, '/system/role', '/system/role')
    expect(result.tabs.map((t) => t.path)).toEqual(['/workbench', '/about'])
    expect(result.navigateTo).toBe('/about')
  })

  it('closing the last active tab falls back to workbench', () => {
    const tabs: TabItem[] = [
      ...createInitialTabs(),
      { path: '/about', title: 'menu.about', pinned: false },
    ]
    const result = removeTab(tabs, '/about', '/about')
    expect(result.navigateTo).toBe('/workbench')
  })

  it('togglePin flips the pinned flag of one tab only', () => {
    const tabs: TabItem[] = [
      ...createInitialTabs(),
      { path: '/about', title: 'menu.about', pinned: false },
    ]
    const next = togglePin(tabs, '/about')
    expect(next[0].pinned).toBe(true)
    expect(next[1].pinned).toBe(true)
    expect(tabs[1].pinned).toBe(false)
  })

  it('closeLeftTabs removes tabs before the anchor but keeps pinned ones', () => {
    const tabs: TabItem[] = [
      { path: '/workbench', title: 'menu.workbench', pinned: true },
      { path: '/system/role', title: 'menu.role', pinned: false },
      { path: '/about', title: 'menu.about', pinned: false },
    ]
    const next = closeLeftTabs(tabs, '/about')
    expect(next.map((t) => t.path)).toEqual(['/workbench', '/about'])
  })

  it('closeRightTabs removes tabs after the anchor', () => {
    const tabs: TabItem[] = [
      { path: '/workbench', title: 'menu.workbench', pinned: true },
      { path: '/system/role', title: 'menu.role', pinned: false },
      { path: '/about', title: 'menu.about', pinned: false },
    ]
    const next = closeRightTabs(tabs, '/system/role')
    expect(next.map((t) => t.path)).toEqual(['/workbench', '/system/role'])
  })

  it('closeOtherTabs keeps only the anchor and pinned tabs', () => {
    const tabs: TabItem[] = [
      { path: '/workbench', title: 'menu.workbench', pinned: true },
      { path: '/system/role', title: 'menu.role', pinned: false },
      { path: '/about', title: 'menu.about', pinned: false },
    ]
    const next = closeOtherTabs(tabs, '/about')
    expect(next.map((t) => t.path)).toEqual(['/workbench', '/about'])
  })

  it('closeAllTabs keeps pinned tabs and navigates to the first survivor', () => {
    const tabs: TabItem[] = [
      { path: '/workbench', title: 'menu.workbench', pinned: true },
      { path: '/system/role', title: 'menu.role', pinned: false },
      { path: '/about', title: 'menu.about', pinned: false },
    ]
    const result = closeAllTabs(tabs)
    expect(result.tabs.map((t) => t.path)).toEqual(['/workbench'])
    expect(result.navigateTo).toBe('/workbench')
  })
})
