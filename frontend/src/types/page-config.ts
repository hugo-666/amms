/** Menu / page / widget preset / module market DTOs matching the backend V4+V5 contract. */

export interface MenuNode {
  /** Tenant code this menu belongs to (platform | tenant code); mock-only partition key */
  tenantId?: string
  id: number
  parentId: number | null
  code: string
  name: string
  i18nKey?: string | null
  icon?: string | null
  path: string
  module?: string | null
  /** M 目录 | C 菜单 | F 按钮（按钮级权限资源节点，仅出现在 menuAll/权限树） */
  menuType?: 'M' | 'C' | 'F'
  permission?: string | null
  keywords?: string | null
  sort: number
  visible: number
  builtin: boolean
  pageId?: number | null
  source?: 'manual' | 'module'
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
  /** Tenant code this page belongs to; mock-only partition key */
  tenantId?: string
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
  source?: 'manual' | 'module'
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

export interface ModuleComponentItem {
  id: number
  moduleId: number
  code: string
  name: string
  pageCode: string
  icon?: string | null
  permission?: string | null
  layoutJson: string
  sort: number
}

export interface ModuleItem {
  id: number
  code: string
  name: string
  description?: string | null
  icon?: string | null
  category?: string | null
  version: number
  status: 'draft' | 'published'
  subscribed: boolean
  selectedComponentIds: number[]
  components: ModuleComponentItem[]
}

export interface ModuleSavePayload {
  code: string
  name: string
  description?: string
  icon?: string
  category?: string
}

export interface ComponentSavePayload {
  code: string
  name: string
  pageCode: string
  icon?: string
  permission?: string
  layoutJson: string
  sort?: number
}

export interface SubscriptionPayload {
  moduleId: number
  componentIds: number[]
}
