/** Menu / page / widget preset DTOs matching the backend V4 contract. */

export interface MenuNode {
  id: number
  parentId: number | null
  code: string
  name: string
  i18nKey?: string | null
  icon?: string | null
  path: string
  module?: string | null
  permission?: string | null
  keywords?: string | null
  sort: number
  visible: number
  builtin: boolean
  pageId?: number | null
  children?: MenuNode[] | null
}

export interface MenuCreatePayload {
  code: string
  name: string
  parentId: number | null
  icon?: string
  i18nKey?: string
  permission?: string
  keywords?: string
  sort?: number
  visible?: number
}

export interface MenuUpdatePayload {
  name: string
  parentId: number | null
  icon?: string
  i18nKey?: string
  path?: string
  module?: string
  permission?: string
  keywords?: string
  sort?: number
  visible?: number
}

/** A single plugin instance inside a page layout; rules are TableDisplayRules for `table`. */
export interface PageLayoutItem {
  key: string
  presetId?: number | null
  rules: Record<string, unknown>
}

export interface PageLayout {
  items: PageLayoutItem[]
}

export interface PageItem {
  id: number
  code: string
  name: string
  renderMode: 'placeholder' | 'schema' | 'static'
  layoutJson: string | null
  version: number
  status: 'draft' | 'published'
  publishedLayoutJson: string | null
  publishedVersion: number
  permission?: string | null
  menuId?: number | null
  builtin: boolean
}

export interface PageVersionItem {
  id: number
  pageId: number
  version: number
  layoutJson: string
  status: 'published' | 'rolled_back'
  operator: string
  changeNote?: string | null
  createdAt: string
}

export interface PresetItem {
  id: number
  pluginKey: string
  name: string
  configJson: string
  queryId?: number | null
  builtin: boolean
  sort: number
}

export interface PresetCreatePayload {
  pluginKey: string
  name: string
  configJson: string
  sort?: number
}

export interface PresetUpdatePayload {
  name: string
  configJson: string
  sort?: number
}
