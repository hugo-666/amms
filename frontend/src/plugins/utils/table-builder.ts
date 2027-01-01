// Pure helpers for the visual table composer ("表格组合器").
// The composer produces a `PluginInstance[]` layout that page management can
// persist and render through `<PluginRenderer />`. Search fields belong to the
// `search` plugin; the `table` plugin only declares `useSearch` (whether to show
// the circular search button that toggles the linked search card).
import type { PluginInstance, SearchField, TableColumn } from '../types'

export const TABLE_FEATURE_KEYS = [
  'showToolbar',
  'useSearch',
  'importable',
  'exportable',
  'showClearFilter',
  'refreshable',
  'fullscreenable',
  'showColumnSettings',
  'showIndex',
  'showSelection',
  'sortable',
  'filterable',
  'editable',
  'fixable',
  'bordered',
  'striped',
  'segmented',
  'paginate',
  'showTotal',
  'showPageSize',
] as const

export type TableFeatureKey = (typeof TABLE_FEATURE_KEYS)[number]
export type TableFeatures = Record<TableFeatureKey, boolean>

export interface BuilderColumn extends Omit<TableColumn, 'formatter'> {
  visible: boolean
}

export interface TableBuilderState {
  features: TableFeatures
  pageSize: number
  columns: BuilderColumn[]
  /** all available search fields (defined by the search plugin) */
  searchFields: SearchField[]
  /** props of the search fields enabled for this page */
  searchSelected: string[]
  searchCollapsible: boolean
  searchMaxVisible: number
}

export interface BuildLayoutOptions {
  title?: string
  tableId?: string
  searchId?: string
}

export const INDEX_COL = '__index__'

export const emptyFeatures = (): TableFeatures =>
  Object.fromEntries(TABLE_FEATURE_KEYS.map((key) => [key, false])) as TableFeatures

export const createBuilderState = (
  searchFields: SearchField[],
  columns: BuilderColumn[],
  preset: 'full' | 'empty' | 'default' = 'default',
): TableBuilderState => {
  const features = emptyFeatures()
  if (preset === 'full' || preset === 'default') {
    for (const key of TABLE_FEATURE_KEYS) features[key] = true
    features.bordered = false
    features.striped = false
  }
  return {
    features,
    pageSize: 10,
    columns: columns.map((column) => ({ ...column })),
    searchFields: searchFields.map((field) => ({ ...field })),
    searchSelected:
      preset === 'empty' ? [] : searchFields.map((field) => field.prop),
    searchCollapsible: true,
    searchMaxVisible: 3,
  }
}

export const enabledSearchFields = (state: TableBuilderState): SearchField[] =>
  state.searchFields.filter((field) => state.searchSelected.includes(field.prop))

export const toTableColumns = (state: TableBuilderState): TableColumn[] =>
  state.columns.map((column) => {
    const clone: Record<string, unknown> = { ...column }
    delete clone.visible
    return clone as unknown as TableColumn
  })

/** Build the copyable `PluginInstance[]` layout from the current composer state. */
export const buildTableLayout = (
  state: TableBuilderState,
  options: BuildLayoutOptions = {},
): PluginInstance[] => {
  const tableId = options.tableId || 'table-1'
  const searchId = options.searchId || 'search-1'
  const fields = enabledSearchFields(state)
  const withSearch = !!state.features.useSearch && fields.length > 0
  const instances: PluginInstance[] = []

  if (withSearch) {
    instances.push({
      id: searchId,
      key: 'search',
      props: {
        fields,
        collapsible: state.searchCollapsible,
        maxVisible: state.searchMaxVisible,
      },
    })
  }

  const tableProps: Record<string, unknown> = {
    title: options.title ?? '',
    ...state.features,
    searchTarget: withSearch ? searchId : '',
    pageSize: state.pageSize,
    columns: toTableColumns(state),
    columnOrder: [
      ...(state.features.showIndex ? [INDEX_COL] : []),
      ...state.columns.map((column) => column.prop),
    ],
    hiddenColumns: state.columns.filter((column) => !column.visible).map((column) => column.prop),
  }
  instances.push({ id: tableId, key: 'table', props: tableProps })
  return instances
}

export const formatLayoutCode = (instances: PluginInstance[]): string =>
  JSON.stringify(instances, null, 2)

/** Vue snippet for page management when it accepts template code instead of JSON. */
export const formatLayoutVue = (instances: PluginInstance[]): string => {
  const json = JSON.stringify(instances, null, 2)
    .split('\n')
    .map((line, index) => (index === 0 ? line : `  ${line}`))
    .join('\n')
  return `<script setup lang="ts">
import { PluginRenderer } from '@/plugins'
import type { PluginInstance } from '@/plugins'

const layout: PluginInstance[] = ${json}
</script>

<template>
  <div class="page-layout">
    <PluginRenderer
      v-for="item in layout"
      :key="item.id"
      :plugin-key="item.key"
      :plugin-props="item.props"
    />
  </div>
</template>
`
}

/** Parse a previously copied JSON layout back into composer state. */
export const parseLayoutCode = (code: string): PluginInstance[] | null => {
  try {
    const parsed: unknown = JSON.parse(code)
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    return parsed.every(
      (item): item is PluginInstance =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as PluginInstance).id === 'string' &&
        ((item as PluginInstance).key === 'search' || (item as PluginInstance).key === 'table'),
    )
      ? parsed
      : null
  } catch {
    return null
  }
}

export const applyLayoutToBuilder = (
  instances: PluginInstance[],
  fallbackFields: SearchField[],
  fallbackColumns: BuilderColumn[],
): TableBuilderState | null => {
  const search = instances.find((item) => item.key === 'search')
  const table = instances.find((item) => item.key === 'table')
  if (!table) return null

  const props = (table.props ?? {}) as Record<string, unknown>
  const features = emptyFeatures()
  for (const key of TABLE_FEATURE_KEYS) features[key] = props[key] === true

  const rawColumns = Array.isArray(props.columns) ? (props.columns as BuilderColumn[]) : []
  const mergedColumns: BuilderColumn[] = rawColumns.length
    ? rawColumns.map((column) => ({
        ...column,
        visible: true,
        sortable: column.sortable === true,
        filterable: column.filterable === true,
        editable: column.editable === true,
        fixed: column.fixed === 'left' || column.fixed === 'right' ? column.fixed : undefined,
      }))
    : fallbackColumns.map((column) => ({ ...column }))

  const hidden = Array.isArray(props.hiddenColumns)
    ? (props.hiddenColumns as string[])
    : []
  for (const column of mergedColumns) {
    if (hidden.includes(column.prop)) column.visible = false
  }
  const order = Array.isArray(props.columnOrder)
    ? (props.columnOrder as string[]).filter((prop) => prop !== INDEX_COL)
    : []
  if (order.length) {
    mergedColumns.sort(
      (a, b) =>
        (order.indexOf(a.prop) < 0 ? order.length : order.indexOf(a.prop)) -
        (order.indexOf(b.prop) < 0 ? order.length : order.indexOf(b.prop)),
    )
  }

  const searchProps = (search?.props ?? {}) as Record<string, unknown>
  const fields = Array.isArray(searchProps.fields)
    ? (searchProps.fields as SearchField[])
    : fallbackFields
  const allFields = [
    ...fields,
    ...fallbackFields.filter((field) => !fields.some((item) => item.prop === field.prop)),
  ]

  return {
    features,
    pageSize: typeof props.pageSize === 'number' ? props.pageSize : 10,
    columns: mergedColumns,
    searchFields: allFields,
    searchSelected: fields.map((field) => field.prop),
    searchCollapsible: searchProps.collapsible !== false,
    searchMaxVisible: typeof searchProps.maxVisible === 'number' ? searchProps.maxVisible : 3,
  }
}
