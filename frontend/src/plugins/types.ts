// Reusable page-layout plugins. A plugin is a self-contained card component plus
// metadata, default props and a settings schema, so the future page settings
// ("页面设置") can list, configure and compose plugins into a page layout.
import type { Component } from 'vue'

export type PluginKey = 'search' | 'table' | 'treeTable' | 'flow' | 'form' | 'tree'

export type PluginCategory = 'query' | 'data' | 'process' | 'form' | 'structure'

/** Setting control descriptor consumed by the future page settings panel */
export interface PluginSettingField {
  key: string
  /** i18n key */
  label: string
  type: 'text' | 'textarea' | 'number' | 'switch' | 'select' | 'json'
  description?: string
  options?: Array<{ label: string; value: string | number | boolean }>
}

export interface PluginDefinition {
  key: PluginKey
  /** i18n key for the display name */
  name: string
  /** i18n key for the description */
  description: string
  /** globally registered icon name (see src/icons/index.ts) */
  icon: string
  category: PluginCategory
  /** default span in a 12-column page layout grid */
  span: number
  version: string
  component: Component
  defaultProps: Record<string, unknown>
  settings: PluginSettingField[]
}

/** A plugin instance saved in a page layout configuration */
export interface PluginInstance {
  id: string
  key: PluginKey
  props?: Record<string, unknown>
}

// ── Shared field / column schemas ──────────────────────────────────────────

export interface PluginOption {
  label: string
  value: string | number
}

export interface SearchField {
  prop: string
  label: string
  type?: 'input' | 'select' | 'date' | 'daterange'
  placeholder?: string
  options?: PluginOption[]
}

export type TagTone = 'primary' | 'success' | 'warning' | 'danger' | 'info'

export interface TableColumn {
  prop: string
  label: string
  width?: number
  minWidth?: number
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
  filterable?: boolean
  editable?: boolean
  editType?: 'input' | 'number' | 'select' | 'date'
  options?: PluginOption[]
  fixed?: 'left' | 'right' | boolean
  ellipsis?: boolean
  /** render value as a colored tag; `tagMap` maps raw values to tones */
  tag?: boolean
  tagMap?: Record<string, TagTone>
  /** render raw value as-is (keeps Element Plus formatter capability out of JSON configs) */
  formatter?: (row: Record<string, unknown>, value: unknown) => string
}

/** A row in the tree table plugin; supports nested children and display metadata. */
export interface TreeRowItem extends Record<string, any> {
  id: string | number
  children?: TreeRowItem[]
  /** globally registered icon name shown before the title cell */
  icon?: string
  /** small badge next to the title, e.g. "new" */
  badge?: string
}

export interface TreeTableColumn extends TableColumn {
  /** render the first column with row.icon and row.badge */
  titleCell?: boolean
}

export type FormFieldType =
  | 'input'
  | 'textarea'
  | 'password'
  | 'number'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'switch'
  | 'rate'
  | 'date'
  | 'daterange'
  | 'time'
  | 'treeselect'
  | 'upload'

export interface FormField {
  prop: string
  label: string
  type: FormFieldType
  required?: boolean
  placeholder?: string
  help?: string
  options?: PluginOption[]
  /** options for `treeselect` */
  treeData?: Array<{ label: string; value: string; children?: FormField['treeData'] }>
  defaultValue?: unknown
  /** grid column span inside the form body (1 = one cell, 2 = two cells, ...) */
  span?: number
  rows?: number
  min?: number
  max?: number
  step?: number
  precision?: number
  suffix?: string
  accept?: string
  multiple?: boolean
  disabled?: boolean
}

export interface TreeNodeItem {
  id: string
  label: string
  children?: TreeNodeItem[]
}
