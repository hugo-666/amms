<template>
  <PluginCard class="table-plugin" :fullscreen="fullscreen" no-padding>
    <template v-if="title || showToolbar" #title>
      <span class="table-title">{{ title }}</span>
    </template>
    <template v-if="showToolbar" #actions>
      <el-tooltip :content="t('plugin.table.search')" placement="top">
        <button
          type="button"
          class="tool-btn"
          :class="{ active: searchActive }"
          :aria-label="t('plugin.table.search')"
          @click="emit('searchToggle')"
        >
          <el-icon><Search /></el-icon>
        </button>
      </el-tooltip>
      <el-tooltip :content="t('plugin.table.refresh')" placement="top">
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
        v-model:visible="settingsOpen"
        placement="bottom-end"
        :width="280"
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
                type="button"
                class="col-pin"
                :class="{ pinned: draftPinned.includes(prop) }"
                :title="t('plugin.table.pin')"
                :aria-label="t('plugin.table.pin')"
                @click="togglePin(prop)"
              >
                <el-icon><Pin /></el-icon>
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
        class="table-body"
        @selection-change="onSelectionChange"
        @sort-change="onSortChange"
      >
        <el-table-column v-if="showIndex" type="index" :label="t('plugin.table.index')" width="64" />
        <el-table-column v-if="showSelection" type="selection" width="44" />
        <el-table-column
          v-for="column in visibleColumns"
          :key="column.prop"
          :prop="column.prop"
          :label="column.label"
          :width="column.width"
          :min-width="column.minWidth"
          :align="column.align"
          :fixed="column.fixed"
          :sortable="column.sortable ? 'custom' : false"
          :show-overflow-tooltip="column.ellipsis"
        >
          <template #default="{ row }">
            {{ column.formatter ? column.formatter(row, row[column.prop]) : row[column.prop] }}
          </template>
        </el-table-column>
        <template #empty>
          <el-empty :description="t('plugin.table.empty')" :image-size="64" />
        </template>
      </el-table>
      <div v-if="loading" class="table-loading">
        <el-icon class="is-loading"><LoaderCircle /></el-icon>
      </div>
    </div>

    <template #footer>
      <div class="table-footer">
        <div class="footer-left">
          <span class="total-text">{{ t('plugin.table.total', { total: totalCount }) }}</span>
          <el-select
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
        </div>
        <el-pagination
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
import { GripVertical, LoaderCircle, Maximize2, Minimize2, Pin, RotateCw, Search, Settings } from 'lucide-vue-next'
import PluginCard from './PluginCard.vue'
import type { TableColumn } from '../types'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    title?: string
    columns?: TableColumn[]
    data?: Record<string, any>[]
    total?: number | null
    loading?: boolean
    showSelection?: boolean
    showIndex?: boolean
    showToolbar?: boolean
    page?: number
    pageSize?: number
    pageSizes?: number[]
    searchActive?: boolean
    paginate?: boolean
    rowKey?: string
  }>(),
  {
    title: '',
    columns: () => [],
    data: () => [],
    total: null,
    loading: false,
    showSelection: true,
    showIndex: true,
    showToolbar: true,
    page: 1,
    pageSize: 10,
    pageSizes: () => [10, 20, 50, 100],
    searchActive: false,
    paginate: true,
    rowKey: 'id',
  },
)

const emit = defineEmits<{
  'update:page': [page: number]
  'update:pageSize': [pageSize: number]
  pageChange: [payload: { page: number; pageSize: number }]
  refresh: []
  searchToggle: []
  selectionChange: [rows: Record<string, any>[]]
  sortChange: [payload: { prop: string; order: 'ascending' | 'descending' | null }]
}>()

// ── Toolbar: fullscreen ────────────────────────────────────────────────────
const fullscreen = ref(false)

// ── Toolbar: column settings (draft state, applied on confirm) ─────────────
const settingsOpen = ref(false)
const columnOrder = ref<string[]>(props.columns.map((column) => column.prop))
const hidden = ref<string[]>([])
const pinned = ref<string[]>([])

const draftOrder = ref<string[]>([])
const draftVisible = reactive<Record<string, boolean>>({})
const draftPinned = ref<string[]>([])

const labelOf = (prop: string) => props.columns.find((column) => column.prop === prop)?.label ?? prop

watch(
  () => props.columns,
  (columns) => {
    const validProps = columns.map((column) => column.prop)
    const kept = columnOrder.value.filter((prop) => validProps.includes(prop))
    columnOrder.value = [...kept, ...validProps.filter((prop) => !kept.includes(prop))]
  },
)

const initDraft = () => {
  draftOrder.value = [...columnOrder.value]
  for (const prop of columnOrder.value) {
    draftVisible[prop] = !hidden.value.includes(prop)
  }
  draftPinned.value = [...pinned.value]
}

watch(settingsOpen, (open) => {
  if (open) initDraft()
})

const allChecked = computed(
  () => draftOrder.value.length > 0 && draftOrder.value.every((prop) => !!draftVisible[prop]),
)
const indeterminate = computed(
  () => draftOrder.value.some((prop) => !!draftVisible[prop]) && !allChecked.value,
)

const toggleAll = (value: unknown) => {
  for (const prop of draftOrder.value) draftVisible[prop] = !!value
}

const togglePin = (prop: string) => {
  draftPinned.value = draftPinned.value.includes(prop)
    ? draftPinned.value.filter((item) => item !== prop)
    : [...draftPinned.value, prop]
}

let dragProp = ''
const onDragStart = (prop: string) => {
  dragProp = prop
}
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
  draftOrder.value = props.columns.map((column) => column.prop)
  for (const prop of draftOrder.value) draftVisible[prop] = true
  draftPinned.value = []
}

const applyDraft = () => {
  columnOrder.value = [...draftOrder.value]
  hidden.value = draftOrder.value.filter((prop) => !draftVisible[prop])
  pinned.value = [...draftPinned.value]
  settingsOpen.value = false
}

const visibleColumns = computed(() =>
  columnOrder.value
    .map((prop) => props.columns.find((column) => column.prop === prop))
    .filter((column): column is TableColumn => !!column && !hidden.value.includes(column.prop))
    .map((column) => ({
      ...column,
      fixed: pinned.value.includes(column.prop) ? ('left' as const) : undefined,
    }))
    .sort((a, b) => Number(!!b.fixed) - Number(!!a.fixed)),
)

// ── Local sorting ──────────────────────────────────────────────────────────
const sortState = ref<{ prop: string; order: 'ascending' | 'descending' | null }>({
  prop: '',
  order: null,
})

const sortedData = computed(() => {
  const list = [...props.data]
  const { prop, order } = sortState.value
  if (!prop || !order) return list
  const direction = order === 'ascending' ? 1 : -1
  return list.sort((a, b) => {
    const left = a[prop]
    const right = b[prop]
    if (typeof left === 'number' && typeof right === 'number') return (left - right) * direction
    return String(left ?? '').localeCompare(String(right ?? '')) * direction
  })
})

const onSortChange = (payload: { prop?: string; order?: 'ascending' | 'descending' | null }) => {
  sortState.value = { prop: payload.prop ?? '', order: payload.order ?? null }
  emit('sortChange', { prop: sortState.value.prop, order: sortState.value.order })
}

// ── Pagination ─────────────────────────────────────────────────────────────
const totalCount = computed(() => props.total ?? props.data.length)
const pagedData = computed(() => {
  if (!props.paginate) return sortedData.value
  const start = (props.page - 1) * props.pageSize
  return sortedData.value.slice(start, start + props.pageSize)
})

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

// ── Selection & refresh ────────────────────────────────────────────────────
const tableRef = ref<{ clearSelection: () => void } | null>(null)
const selectedRows = ref<Record<string, any>[]>([])

const onSelectionChange = (rows: Record<string, any>[]) => {
  selectedRows.value = rows
  emit('selectionChange', rows)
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
})
</script>

<style scoped lang="scss">
.table-plugin {
  :deep(.plugin-card-body) {
    display: flex;
    flex-direction: column;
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

.table-body {
  width: 100%;
  font-size: 13px;

  :deep(.el-table) {
    --el-table-border-color: var(--amms-wb-divider);
    --el-table-header-bg-color: var(--amms-inset);
    --el-table-header-text-color: var(--amms-text-main);
    --el-table-text-color: var(--amms-text-main);
    --el-table-row-hover-bg-color: var(--amms-inset);
    --el-table-bg-color: transparent;
    --el-table-tr-bg-color: transparent;
  }

  :deep(th.el-table__cell) {
    font-weight: 600;
  }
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

// Column settings popover content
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
  gap: 8px;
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
