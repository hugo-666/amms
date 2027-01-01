// Pure helpers for the visual table composer ("表格组合器").
// The table plugin is ONE reusable component. The composer only outputs display
// rules (TablePlugin props) that page management stores and passes to the same
// `<TablePlugin />` / `<PluginRenderer plugin-key="table" />`; it never generates
// a second table implementation or a search card.
import type { TableColumn } from '../types'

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
}

/** Display rules saved by page management and passed to the shared TablePlugin. */
export type TableDisplayRules = TableFeatures & {
  title: string
  pageSize: number
  columns: TableColumn[]
  columnOrder: string[]
  hiddenColumns: string[]
}

export interface BuildRulesOptions {
  title?: string
}

export const INDEX_COL = '__index__'

export const emptyFeatures = (): TableFeatures =>
  Object.fromEntries(TABLE_FEATURE_KEYS.map((key) => [key, false])) as TableFeatures

export const createBuilderState = (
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
  }
}

export const toTableColumns = (state: TableBuilderState): TableColumn[] =>
  state.columns.map((column) => {
    const clone: Record<string, unknown> = { ...column }
    delete clone.visible
    return clone as unknown as TableColumn
  })

/** Build the copyable display rules for the single reusable table plugin. */
export const buildTableRules = (
  state: TableBuilderState,
  options: BuildRulesOptions = {},
): TableDisplayRules => ({
  title: options.title ?? '',
  ...state.features,
  pageSize: state.pageSize,
  columns: toTableColumns(state),
  columnOrder: [
    ...(state.features.showIndex ? [INDEX_COL] : []),
    ...state.columns.map((column) => column.prop),
  ],
  hiddenColumns: state.columns.filter((column) => !column.visible).map((column) => column.prop),
})

export const formatRulesCode = (rules: TableDisplayRules): string =>
  JSON.stringify(rules, null, 2)

/** Parse rules JSON previously copied from the composer. */
export const parseRulesCode = (code: string): TableDisplayRules | null => {
  try {
    const parsed: unknown = JSON.parse(code)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const candidate = parsed as Record<string, unknown>
    const hasFeatures = TABLE_FEATURE_KEYS.some((key) => typeof candidate[key] === 'boolean')
    const hasColumns = Array.isArray(candidate.columns)
    return hasFeatures || hasColumns ? (candidate as unknown as TableDisplayRules) : null
  } catch {
    return null
  }
}

export const applyRulesToBuilder = (
  rules: TableDisplayRules,
  fallbackColumns: BuilderColumn[],
): TableBuilderState => {
  const features = emptyFeatures()
  for (const key of TABLE_FEATURE_KEYS) features[key] = rules[key] === true

  const rawColumns = Array.isArray(rules.columns) ? (rules.columns as BuilderColumn[]) : []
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

  const hidden = Array.isArray(rules.hiddenColumns) ? rules.hiddenColumns : []
  for (const column of mergedColumns) {
    if (hidden.includes(column.prop)) column.visible = false
  }
  const order = Array.isArray(rules.columnOrder)
    ? rules.columnOrder.filter((prop) => prop !== INDEX_COL)
    : []
  if (order.length) {
    mergedColumns.sort(
      (a, b) =>
        (order.indexOf(a.prop) < 0 ? order.length : order.indexOf(a.prop)) -
        (order.indexOf(b.prop) < 0 ? order.length : order.indexOf(b.prop)),
    )
  }

  return {
    features,
    pageSize: typeof rules.pageSize === 'number' ? rules.pageSize : 10,
    columns: mergedColumns,
  }
}
