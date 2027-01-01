<template>
  <PluginCard
    class="table-plugin"
    :class="{
      'is-segmented': segmented,
      'is-bordered': bordered,
      'is-striped': striped,
      'is-no-header': !(title || (showToolbar && hasToolbarActions)),
      'is-no-footer': !(showTotal || showPageSize || paginate),
    }"
    :fullscreen="fullscreen"
    no-padding
  >
    <template v-if="title || hasToolbarActions" #title>
      <span class="table-title">{{ title }}</span>
    </template>
    <template v-if="showToolbar && hasToolbarActions" #actions>
      <el-button v-if="importable" type="primary" size="small" :icon="Upload" @click="triggerImport">
        {{ t('plugin.table.import') }}
      </el-button>
      <el-button v-if="exportable" type="primary" size="small" :icon="Download" @click="onExport">
        {{ t('plugin.table.export') }}
      </el-button>
      <el-tooltip v-if="useSearch" :content="t('plugin.table.search')" placement="top">
        <button
          type="button"
          class="tool-btn search-tool-btn"
          :class="{ active: searchActive }"
          :aria-label="t('plugin.table.search')"
          @click="emit('searchToggle')"
        >
          <el-icon><Search /></el-icon>
        </button>
      </el-tooltip>
      <el-tooltip
        v-if="showClearFilter && filterable"
        :content="t('plugin.table.clearFilter')"
        placement="top"
      >
        <button
          type="button"
          class="tool-btn"
          :class="{ active: hasActiveFilters }"
          :aria-label="t('plugin.table.clearFilter')"
          @click="clearAllFilters"
        >
          <el-icon><ListFilter /></el-icon>
        </button>
      </el-tooltip>
      <el-tooltip v-if="refreshable" :content="t('plugin.table.refresh')" placement="top">
        <button
          type="button"
          class="tool-btn"
          :aria-label="t('plugin.table.refresh')"
          @click="onRefresh"
        >
          <el-icon :class="{ spinning: loading }"><RotateCw /></el-icon>
        </button>
      </el-tooltip>
      <el-tooltip
        v-if="fullscreenable"
        :content="fullscreen ? t('plugin.table.exitFullscreen') : t('plugin.table.fullscreen')"
        placement="top"
      >
        <button
          type="button"
          class="tool-btn"
          :aria-label="fullscreen ? t('plugin.table.exitFullscreen') : t('plugin.table.fullscreen')"
          @click="fullscreen = !fullscreen"
        >
          <el-icon><Minimize2 v-if="fullscreen" /><Maximize2 v-else /></el-icon>
        </button>
      </el-tooltip>
      <el-popover
        v-if="showColumnSettings"
        v-model:visible="settingsOpen"
        placement="bottom-end"
        :width="300"
        trigger="click"
        popper-class="table-column-popper"
      >
        <template #reference>
          <button
            type="button"
            class="tool-btn"
            :class="{ active: settingsOpen }"
            :aria-label="t('plugin.table.columnSettings')"
          >
            <el-icon><Settings /></el-icon>
          </button>
        </template>
        <div class="col-panel">
          <div class="col-panel-head">
            <el-checkbox
              :model-value="allChecked"
              :indeterminate="indeterminate"
              @change="toggleAll"
            >
              {{ t('plugin.table.selectAll') }}
            </el-checkbox>
          </div>
          <div class="col-panel-list">
            <div
              v-for="prop in draftOrder"
              :key="prop"
              class="col-row"
              draggable="true"
              @dragstart="onDragStart(prop)"
              @dragover.prevent
              @drop="onDrop(prop)"
            >
              <el-checkbox v-model="draftVisible[prop]" />
              <el-icon class="col-grip"><GripVertical /></el-icon>
              <span class="col-name">{{ labelOf(prop) }}</span>
              <button
                v-if="fixable"
                type="button"
                class="col-pin"
                :class="{ pinned: draftFixed[prop] === 'left' }"
                :title="t('plugin.table.pinLeft')"
                :aria-label="t('plugin.table.pinLeft')"
                @click="togglePin(prop, 'left')"
              >
                <el-icon><ArrowLeftToLine /></el-icon>
              </button>
              <button
                v-if="fixable"
                type="button"
                class="col-pin"
                :class="{ pinned: draftFixed[prop] === 'right' }"
                :title="t('plugin.table.pinRight')"
                :aria-label="t('plugin.table.pinRight')"
                @click="togglePin(prop, 'right')"
              >
                <el-icon><ArrowRightToLine /></el-icon>
              </button>
            </div>
          </div>
          <div class="col-panel-foot">
            <button type="button" class="link muted" @click="resetDraft">
              {{ t('plugin.table.resetDefault') }}
            </button>
            <div class="foot-actions">
              <button type="button" class="link" @click="settingsOpen = false">
                {{ t('plugin.table.cancel') }}
              </button>
              <button type="button" class="link primary" @click="applyDraft">
                {{ t('plugin.table.confirm') }}
              </button>
            </div>
          </div>
        </div>
      </el-popover>
    </template>

    <div class="table-wrap">
      <el-table
        ref="tableRef"
        :data="pagedData"
        :row-key="rowKey"
        :border="bordered"
        :stripe="striped"
        class="table-body"
        @selection-change="onSelectionChange"
        @sort-change="onSortChange"
      >
        <template v-for="item in renderedColumns" :key="item.key">
          <el-table-column
            v-if="item.kind === 'index'"
            type="index"
            :label="t('plugin.table.index')"
            :width="64"
            :fixed="item.fixed"
          />
          <el-table-column
            v-else-if="item.kind === 'selection'"
            type="selection"
            :width="44"
            :fixed="item.fixed"
          />
          <el-table-column
            v-else-if="item.column"
            :prop="item.column.prop"
            :label="item.column.label"
            :width="item.column.width"
            :min-width="item.column.minWidth"
            :align="item.column.align"
            :fixed="item.fixed"
            :sortable="sortable && item.column.sortable ? 'custom' : false"
            :show-overflow-tooltip="item.column.ellipsis && !isColumnEditing(item.column.prop)"
          >
            <template v-if="filterable && item.column.filterable" #header>
              <div class="th-with-filter">
                <span>{{ item.column.label }}</span>
                <el-popover
                  :width="210"
                  trigger="click"
                  placement="bottom-start"
                  popper-class="table-filter-popper"
                >
                  <template #reference>
                    <button
                      type="button"
                      class="filter-btn"
                      :class="{ active: (activeFilters[item.column.prop] ?? []).length > 0 }"
                      :aria-label="t('plugin.table.filter')"
                    >
                      <el-icon><ListFilter /></el-icon>
                    </button>
                  </template>
                  <div class="filter-panel">
                    <div class="filter-head">
                      <el-checkbox
                        :model-value="filterAllChecked(item.column.prop)"
                        :indeterminate="filterIndeterminate(item.column.prop)"
                        @change="toggleFilterAll(item.column.prop, $event)"
                      >
                        {{ t('plugin.table.selectAll') }}
                      </el-checkbox>
                    </div>
                    <el-checkbox-group
                      class="filter-values"
                      :model-value="activeFilters[item.column.prop] ?? []"
                      @change="onFilterChange(item.column.prop, $event)"
                    >
                      <el-checkbox
                        v-for="value in filterOptions(item.column.prop)"
                        :key="value"
                        :value="value"
                      >
                        {{ value }}
                      </el-checkbox>
                    </el-checkbox-group>
                    <div class="filter-foot">
                      <button type="button" class="link muted" @click="clearColumnFilter(item.column.prop)">
                        {{ t('plugin.table.clearFilter') }}
                      </button>
                    </div>
                  </div>
                </el-popover>
              </div>
            </template>
            <template #default="{ row }">
              <div v-if="isColumnEditing(item.column.prop) && editing?.row === row" class="cell-editor">
                <el-input
                  v-if="editorType(item.column) === 'input'"
                  v-model="editDraft"
                  size="small"
                  @blur="commitEdit"
                  @keydown.enter="commitEdit"
                  @keydown.escape.stop="cancelEdit"
                />
                <el-input-number
                  v-else-if="editorType(item.column) === 'number'"
                  v-model="editDraft"
                  size="small"
                  controls-position="right"
                  class="editor-number"
                  @change="commitEdit"
                  @keydown.enter="commitEdit"
                  @keydown.escape.stop="cancelEdit"
                />
                <el-select
                  v-else-if="editorType(item.column) === 'select'"
                  v-model="editDraft"
                  size="small"
                  @change="commitEdit"
                  @visible-change="(open: boolean) => !open && commitEdit()"
                >
                  <el-option
                    v-for="option in item.column.options ?? []"
                    :key="String(option.value)"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
                <el-date-picker
                  v-else
                  v-model="editDraft"
                  type="date"
                  size="small"
                  value-format="YYYY-MM-DD"
                  @change="commitEdit"
                />
              </div>
              <button
                v-else-if="isEditable(row, item.column)"
                type="button"
                class="cell-edit-trigger"
                :title="t('plugin.table.editCell')"
                @click="startEdit(row, item.column)"
              >
                {{ displayCell(row, item.column) }}
              </button>
              <el-tag
                v-else-if="item.column.tag"
                size="small"
                effect="light"
                :type="tagTone(item.column, row[item.column.prop])"
              >
                {{ displayCell(row, item.column) }}
              </el-tag>
              <span v-else>{{ displayCell(row, item.column) }}</span>
            </template>
          </el-table-column>
        </template>
        <template #empty>
          <el-empty :description="t('plugin.table.empty')" :image-size="64" />
        </template>
      </el-table>
      <div v-if="loading" class="table-loading">
        <el-icon class="is-loading"><LoaderCircle /></el-icon>
      </div>
    </div>

    <input
      ref="fileInputRef"
      type="file"
      accept=".csv,.json"
      class="hidden-file"
      @change="onImportFile"
    />

    <template v-if="showTotal || showPageSize || paginate" #footer>
      <div class="table-footer">
        <div class="footer-left">
          <span v-if="showTotal" class="total-text">
            {{ t('plugin.table.total', { total: totalCount }) }}
          </span>
          <el-select
            v-if="showPageSize"
            :model-value="pageSize"
            size="small"
            class="page-size-select"
            @change="onPageSizeChange"
          >
            <el-option
              v-for="size in pageSizes"
              :key="size"
              :label="t('plugin.table.pageSize', { size })"
              :value="size"
            />
          </el-select>
          <button
            v-if="showClearFilter && filterable && hasActiveFilters"
            type="button"
            class="link primary"
            @click="clearAllFilters"
          >
            {{ t('plugin.table.clearFilter') }}
          </button>
        </div>
        <el-pagination
          v-if="paginate"
          :current-page="page"
          :page-size="pageSize"
          :total="totalCount"
          background
          layout="prev, pager, next"
          @current-change="onPageChange"
        />
      </div>
    </template>
  </PluginCard>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  Download,
  GripVertical,
  ListFilter,
  LoaderCircle,
  Maximize2,
  Minimize2,
  RotateCw,
  Search,
  Settings,
  Upload,
} from 'lucide-vue-next'
import PluginCard from './PluginCard.vue'
import type { TableColumn, TagTone } from '../types'
import {
  filterRows,
  parseImportFile,
  sortRows,
  toCsv,
  uniqueColumnValues,
  type Row,
} from '../utils/table-utils'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    title?: string
    columns?: TableColumn[]
    data?: Row[]
    total?: number | null
    loading?: boolean
    showSelection?: boolean
    showIndex?: boolean
    showToolbar?: boolean
    page?: number
    pageSize?: number
    pageSizes?: number[]
    searchActive?: boolean
    useSearch?: boolean
    searchTarget?: string
    paginate?: boolean
    showTotal?: boolean
    showPageSize?: boolean
    sortable?: boolean
    fixable?: boolean
    showClearFilter?: boolean
    refreshable?: boolean
    fullscreenable?: boolean
    showColumnSettings?: boolean
    columnOrder?: string[]
    hiddenColumns?: string[]
    rowKey?: string
    bordered?: boolean
    striped?: boolean
    segmented?: boolean
    filterable?: boolean
    editable?: boolean
    importable?: boolean
    exportable?: boolean
  }>(),
  {
    title: '',
    columns: () => [],
    data: () => [],
    total: null,
    loading: false,
    showSelection: false,
    showIndex: false,
    showToolbar: false,
    page: 1,
    pageSize: 10,
    pageSizes: () => [10, 20, 50, 100],
    searchActive: false,
    useSearch: false,
    searchTarget: '',
    paginate: false,
    showTotal: false,
    showPageSize: false,
    sortable: false,
    fixable: false,
    showClearFilter: false,
    refreshable: false,
    fullscreenable: false,
    showColumnSettings: false,
    columnOrder: () => [],
    hiddenColumns: () => [],
    rowKey: 'id',
    bordered: false,
    striped: false,
    segmented: false,
    filterable: false,
    editable: false,
    importable: false,
    exportable: false,
  },
)

const emit = defineEmits<{
  'update:data': [rows: Row[]]
  'update:page': [page: number]
  'update:pageSize': [pageSize: number]
  pageChange: [payload: { page: number; pageSize: number }]
  refresh: []
  searchToggle: []
  selectionChange: [rows: Row[]]
  sortChange: [payload: { prop: string; order: 'ascending' | 'descending' | null }]
  filterChange: [filters: Record<string, string[]>]
  cellEdit: [payload: { row: Row; prop: string; value: unknown; oldValue: unknown }]
  import: [rows: Row[]]
  export: [rows: Row[]]
}>()

const hasToolbarActions = computed(
  () =>
    props.importable ||
    props.exportable ||
    props.useSearch ||
    (props.showClearFilter && props.filterable) ||
    props.refreshable ||
    props.fullscreenable ||
    props.showColumnSettings,
)

// ── Data, sorting, filtering, pagination ───────────────────────────────────
const rows = ref<Row[]>([...props.data])
watch(
  () => props.data,
  (next) => { rows.value = [...next] },
)

const sortState = ref<{ prop: string; order: 'ascending' | 'descending' | null }>({
  prop: '',
  order: null,
})
const activeFilters = reactive<Record<string, string[]>>({})

const hasActiveFilters = computed(() =>
  Object.values(activeFilters).some((values) => values.length > 0),
)
const processedRows = computed(() =>
  sortRows(filterRows(rows.value, activeFilters), sortState.value.prop, sortState.value.order),
)
const totalCount = computed(() => props.total ?? processedRows.value.length)
const pagedData = computed(() => {
  if (!props.paginate) return processedRows.value
  const start = (props.page - 1) * props.pageSize
  return processedRows.value.slice(start, start + props.pageSize)
})

const onSortChange = (payload: { prop?: string; order?: 'ascending' | 'descending' | null }) => {
  sortState.value = { prop: payload.prop ?? '', order: payload.order ?? null }
  emit('sortChange', { prop: sortState.value.prop, order: sortState.value.order })
}

const filterOptions = (prop: string) => uniqueColumnValues(rows.value, prop)
const filterAllChecked = (prop: string) => {
  const options = filterOptions(prop)
  return options.length > 0 && (activeFilters[prop]?.length ?? 0) === options.length
}
const filterIndeterminate = (prop: string) => {
  const count = activeFilters[prop]?.length ?? 0
  return count > 0 && !filterAllChecked(prop)
}
const notifyFilters = () => {
  emit('update:page', 1)
  emit('filterChange', { ...activeFilters })
}
const toggleFilterAll = (prop: string, checked: unknown) => {
  activeFilters[prop] = checked ? filterOptions(prop) : []
  notifyFilters()
}
const onFilterChange = (prop: string, values: unknown) => {
  activeFilters[prop] = (values as string[]) ?? []
  notifyFilters()
}
const clearColumnFilter = (prop: string) => {
  activeFilters[prop] = []
  notifyFilters()
}
const clearAllFilters = () => {
  for (const key of Object.keys(activeFilters)) delete activeFilters[key]
  notifyFilters()
}

const onPageChange = (nextPage: number) => {
  emit('update:page', nextPage)
  emit('pageChange', { page: nextPage, pageSize: props.pageSize })
  tableRef.value?.clearSelection()
}
const onPageSizeChange = (nextSize: number) => {
  emit('update:pageSize', nextSize)
  emit('update:page', 1)
  emit('pageChange', { page: 1, pageSize: nextSize })
  tableRef.value?.clearSelection()
}

// ── Toolbar: fullscreen, column settings (order / visibility / fixed side) ──
const fullscreen = ref(false)
const settingsOpen = ref(false)
const INDEX_COL = '__index__'
const SELECTION_COL = '__selection__'

const allColumnProps = computed(() => [
  ...(props.showIndex ? [INDEX_COL] : []),
  ...props.columns.map((column) => column.prop),
])
const labelOf = (prop: string) =>
  prop === INDEX_COL
    ? t('plugin.table.index')
    : (props.columns.find((column) => column.prop === prop)?.label ?? prop)
const defaultFixedOf = (prop: string): 'left' | 'right' | undefined => {
  const fixed = props.columns.find((column) => column.prop === prop)?.fixed
  if (fixed === 'left' || fixed === 'right') return fixed
  return undefined
}

const orderedFromProps = (props.columnOrder ?? []).filter((prop) => allColumnProps.value.includes(prop))
const activeOrder = ref<string[]>([
  ...orderedFromProps,
  ...allColumnProps.value.filter((prop) => !orderedFromProps.includes(prop)),
])
const hidden = ref<string[]>(
  (props.hiddenColumns ?? []).filter((prop) => allColumnProps.value.includes(prop)),
)
const fixedMap = reactive<Record<string, 'left' | 'right' | undefined>>(
  Object.fromEntries(allColumnProps.value.map((prop) => [prop, defaultFixedOf(prop)])),
)

const draftOrder = ref<string[]>([])
const draftVisible = reactive<Record<string, boolean>>({})
const draftFixed = reactive<Record<string, 'left' | 'right' | undefined>>({})

watch(allColumnProps, (validProps) => {
  const kept = activeOrder.value.filter((prop) => validProps.includes(prop))
  const added = validProps.filter((prop) => !kept.includes(prop))
  if (added.includes(INDEX_COL)) {
    activeOrder.value = [INDEX_COL, ...kept, ...added.filter((prop) => prop !== INDEX_COL)]
  } else {
    activeOrder.value = [...kept, ...added]
  }
  hidden.value = hidden.value.filter((prop) => validProps.includes(prop))
  for (const prop of Object.keys(fixedMap)) {
    if (!validProps.includes(prop)) delete fixedMap[prop]
  }
  for (const prop of validProps) {
    if (!(prop in fixedMap)) fixedMap[prop] = defaultFixedOf(prop)
  }
})

watch(
  () => [props.columnOrder, props.hiddenColumns],
  () => {
    const valid = allColumnProps.value
    const ordered = (props.columnOrder ?? []).filter((prop) => valid.includes(prop))
    activeOrder.value = [
      ...ordered,
      ...valid.filter((prop) => !ordered.includes(prop)),
    ]
    hidden.value = (props.hiddenColumns ?? []).filter((prop) => valid.includes(prop))
    for (const prop of valid) fixedMap[prop] = defaultFixedOf(prop)
  },
  { deep: true },
)

const initDraft = () => {
  draftOrder.value = [...activeOrder.value]
  for (const prop of activeOrder.value) {
    draftVisible[prop] = !hidden.value.includes(prop)
    draftFixed[prop] = fixedMap[prop]
  }
}
watch(settingsOpen, (open) => { if (open) initDraft() })

const allChecked = computed(
  () => draftOrder.value.length > 0 && draftOrder.value.every((prop) => !!draftVisible[prop]),
)
const indeterminate = computed(
  () => draftOrder.value.some((prop) => !!draftVisible[prop]) && !allChecked.value,
)
const toggleAll = (value: unknown) => {
  for (const prop of draftOrder.value) draftVisible[prop] = !!value
}
const togglePin = (prop: string, side: 'left' | 'right') => {
  draftFixed[prop] = draftFixed[prop] === side ? undefined : side
}

let dragProp = ''
const onDragStart = (prop: string) => { dragProp = prop }
const onDrop = (targetProp: string) => {
  const moving = dragProp
  dragProp = ''
  if (!moving || moving === targetProp) return
  const next = draftOrder.value.filter((prop) => prop !== moving)
  const index = next.indexOf(targetProp)
  if (index < 0) return
  next.splice(index, 0, moving)
  draftOrder.value = next
}
const resetDraft = () => {
  draftOrder.value = allColumnProps.value
  for (const prop of draftOrder.value) {
    draftVisible[prop] = true
    draftFixed[prop] = defaultFixedOf(prop)
  }
}
const applyDraft = () => {
  activeOrder.value = [...draftOrder.value]
  hidden.value = draftOrder.value.filter((prop) => !draftVisible[prop])
  for (const prop of draftOrder.value) fixedMap[prop] = draftFixed[prop]
  settingsOpen.value = false
}

interface RenderedColumn {
  key: string
  kind: 'index' | 'selection' | 'data'
  prop: string
  column?: TableColumn
  fixed?: 'left' | 'right'
}
const renderedColumns = computed<RenderedColumn[]>(() => {
  const rank = (fixed?: 'left' | 'right') => (fixed === 'left' ? 0 : fixed === 'right' ? 2 : 1)
  const fixedOf = (prop: string) => (props.fixable ? fixedMap[prop] : undefined)
  const ordered = activeOrder.value
    .filter((prop) => !hidden.value.includes(prop))
    .map((prop): RenderedColumn | null => {
      if (prop === INDEX_COL) return { key: prop, kind: 'index', prop, fixed: fixedOf(prop) }
      const column = props.columns.find((item) => item.prop === prop)
      return column ? { key: prop, kind: 'data', prop, column, fixed: fixedOf(prop) } : null
    })
    .filter((item): item is RenderedColumn => !!item)
    .sort((a, b) => rank(a.fixed) - rank(b.fixed))
  return props.showSelection
    ? [{ key: SELECTION_COL, kind: 'selection', prop: SELECTION_COL }, ...ordered]
    : ordered
})

// ── Cell editing ───────────────────────────────────────────────────────────
const editing = ref<{ row: Row; prop: string } | null>(null)
const editDraft = ref<any>('')

const isEditable = (row: Row, column: TableColumn) =>
  props.editable && (column.editable ?? true) && rows.value.includes(row)
const isColumnEditing = (prop: string) => editing.value?.prop === prop
const editorType = (column: TableColumn) => column.editType ?? 'input'
const startEdit = (row: Row, column: TableColumn) => {
  editing.value = { row, prop: column.prop }
  editDraft.value = row[column.prop] ?? (column.editType === 'number' ? undefined : '')
}
const commitEdit = () => {
  const current = editing.value
  if (!current) return
  const index = rows.value.indexOf(current.row)
  const oldValue = current.row[current.prop]
  if (index >= 0 && editDraft.value !== oldValue) {
    const next = [...rows.value]
    next[index] = { ...current.row, [current.prop]: editDraft.value }
    rows.value = next
    emit('update:data', next)
    emit('cellEdit', { row: next[index], prop: current.prop, value: editDraft.value, oldValue })
  }
  editing.value = null
}
const cancelEdit = () => { editing.value = null }
const displayCell = (row: Row, column: TableColumn) => {
  const value = row[column.prop]
  return column.formatter ? column.formatter(row, value) : value ?? ''
}
const tagTone = (column: TableColumn, value: unknown): TagTone =>
  column.tagMap?.[String(value)] ?? 'info'

// ── Import / export ────────────────────────────────────────────────────────
const fileInputRef = ref<HTMLInputElement | null>(null)
const triggerImport = () => fileInputRef.value?.click()
const onImportFile = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const imported = parseImportFile(file.name, await file.text())
    if (!imported.length) {
      ElMessage.warning(t('plugin.table.importEmpty'))
      return
    }
    const next = [...rows.value, ...imported]
    rows.value = next
    emit('update:data', next)
    emit('import', imported)
    ElMessage.success(t('plugin.table.imported', { count: imported.length }))
  } catch {
    ElMessage.error(t('plugin.table.importFailed'))
  }
}
const onExport = () => {
  const exportRows = processedRows.value
  const columns = renderedColumns.value
    .filter((item) => item.kind === 'data' && item.column)
    .map((item) => ({ prop: item.prop, label: item.column!.label }))
  const csv = `\uFEFF${toCsv(exportRows, columns)}`
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `amms-table-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
  emit('export', exportRows)
}

// ── Selection & keyboard ───────────────────────────────────────────────────
const tableRef = ref<{ clearSelection: () => void } | null>(null)
const selectedRows = ref<Row[]>([])
const onSelectionChange = (selection: Row[]) => {
  selectedRows.value = selection
  emit('selectionChange', selection)
}
const onRefresh = () => emit('refresh')
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && fullscreen.value) fullscreen.value = false
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

defineExpose({
  clearSelection: () => tableRef.value?.clearSelection(),
  getSelectedRows: () => selectedRows.value,
  getRows: () => rows.value,
  setRows: (next: Row[]) => { rows.value = [...next]; emit('update:data', rows.value) },
  clearFilters: clearAllFilters,
})
</script>

<style scoped lang="scss">
.table-plugin {
  :deep(.plugin-card-body) {
    display: flex;
    flex-direction: column;
  }

  &.is-no-header :deep(.plugin-card-header),
  &.is-no-footer :deep(.plugin-card-footer) {
    display: none;
  }

  &.is-fullscreen :deep(.plugin-card-body) {
    overflow: auto;
  }
}

.table-title {
  overflow: hidden;
  text-overflow: ellipsis;
}

.tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--amms-border);
  border-radius: 50%;
  background: transparent;
  color: var(--amms-text-secondary);
  cursor: pointer;
  transition: color 0.18s ease, border-color 0.18s ease, background-color 0.18s ease;

  &:hover {
    color: var(--amms-primary);
    border-color: var(--amms-primary);
  }

  &.active {
    color: #ffffff;
    background: var(--amms-primary);
    border-color: var(--amms-primary);
  }
}

.search-tool-btn {
  background: var(--amms-primary);
  border-color: var(--amms-primary);
  color: #ffffff;
  font-size: 16px;

  &:hover,
  &.active {
    background: var(--amms-primary-hover);
    border-color: var(--amms-primary-hover);
    color: #ffffff;
  }
}

.spinning {
  animation: table-spin 0.9s linear infinite;
}

@keyframes table-spin {
  to {
    transform: rotate(360deg);
  }
}

.table-wrap {
  position: relative;
  min-height: 160px;
}

.table-loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--amms-pref-panel) 70%, transparent);
  color: var(--amms-primary);
  font-size: 24px;
}

.hidden-file {
  display: none;
}

.table-body {
  width: 100%;
  font-size: 13px;

  :deep(.el-table) {
    --el-table-border-color: var(--amms-wb-divider);
    --el-table-header-bg-color: var(--amms-inset);
    --el-table-header-text-color: var(--amms-text-main);
    --el-table-text-color: var(--amms-text-main);
    --el-table-row-hover-bg-color: var(--amms-inset);
    --el-table-striped-bg-color: color-mix(in srgb, var(--amms-inset) 55%, var(--amms-pref-panel));
    --el-table-bg-color: transparent;
    --el-table-tr-bg-color: transparent;
  }

  :deep(th.el-table__cell) {
    font-weight: 600;
    height: 44px;
  }

  :deep(.el-table__cell) {
    padding: 10px 0;
  }
}

.is-segmented .table-body :deep(th.el-table__cell:not(:last-child)) {
  border-right: 1px solid var(--amms-wb-divider);
}

.is-bordered .table-body :deep(.el-table) {
  border: 1px solid var(--amms-wb-divider);
}

.th-with-filter {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.filter-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: var(--amms-radius-sm);
  background: transparent;
  color: var(--amms-text-muted);
  cursor: pointer;

  &:hover,
  &.active {
    color: var(--amms-primary);
    background: color-mix(in srgb, var(--amms-primary) 10%, transparent);
  }
}

.filter-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.filter-head {
  padding-bottom: 6px;
  border-bottom: 1px solid var(--amms-wb-divider);
}

.filter-values {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 220px;
  overflow-y: auto;
}

.filter-foot {
  display: flex;
  justify-content: flex-end;
  padding-top: 6px;
  border-top: 1px solid var(--amms-wb-divider);
}

.cell-edit-trigger {
  display: block;
  width: 100%;
  padding: 2px 4px;
  margin: -2px -4px;
  border: 1px dashed transparent;
  border-radius: var(--amms-radius-sm);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: inherit;
  cursor: text;

  &:hover {
    border-color: var(--amms-primary);
    background: color-mix(in srgb, var(--amms-primary) 6%, transparent);
  }
}

.cell-editor {
  display: flex;
  align-items: center;
  width: 100%;

  :deep(.el-select),
  :deep(.el-date-editor) {
    width: 100%;
  }
}

.editor-number {
  width: 100%;
}

.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.footer-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.total-text {
  font-size: 13px;
  color: var(--amms-text-secondary);
  white-space: nowrap;
}

.page-size-select {
  width: 112px;
}

.col-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.col-panel-head {
  padding-bottom: 6px;
  border-bottom: 1px solid var(--amms-wb-divider);
}

.col-panel-list {
  max-height: 260px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.col-row {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 4px;
  border-radius: var(--amms-radius-sm);
  cursor: grab;

  &:hover {
    background: var(--amms-inset);
  }
}

.col-grip {
  color: var(--amms-text-muted);
  cursor: grab;
}

.col-name {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  color: var(--amms-text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.col-pin {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--amms-radius-sm);
  background: transparent;
  color: var(--amms-text-muted);
  cursor: pointer;

  &:hover {
    color: var(--amms-primary);
  }

  &.pinned {
    color: var(--amms-primary);
    background: color-mix(in srgb, var(--amms-primary) 12%, transparent);
  }
}

.col-panel-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--amms-wb-divider);
}

.foot-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.link {
  border: 0;
  background: transparent;
  padding: 0;
  font-size: 13px;
  color: var(--amms-text-main);
  cursor: pointer;

  &:hover {
    color: var(--amms-primary);
  }

  &.primary {
    color: var(--amms-primary);
    font-weight: 600;
  }

  &.muted {
    color: var(--amms-text-muted);
  }
}
</style>
