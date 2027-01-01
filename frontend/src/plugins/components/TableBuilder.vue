<template>
  <div class="builder">
    <!-- 1. Top feature bar: every table capability is opt-in -->
    <BuilderCard
      :title="t('plugin.builder.featureTitle')"
      :description="t('plugin.builder.featureDesc')"
    >
      <template #actions>
        <button type="button" class="mini-btn" @click="setFeatures(true)">
          {{ t('plugin.builder.selectAll') }}
        </button>
        <button type="button" class="mini-btn" @click="setFeatures(false)">
          {{ t('plugin.builder.clearAll') }}
        </button>
        <button type="button" class="mini-btn primary" @click="resetPreset">
          {{ t('plugin.builder.resetDefault') }}
        </button>
      </template>
      <div v-for="group in featureGroups" :key="group.label" class="feature-row">
        <span class="feature-group-label">{{ t(group.label) }}</span>
        <div class="feature-items">
          <el-checkbox
            v-for="feature in group.items"
            :key="feature"
            v-model="state.features[feature]"
          >
            {{ t(`plugin.builder.features.${feature}`) }}
          </el-checkbox>
        </div>
      </div>
    </BuilderCard>

    <!-- 2. Column configuration: order / visible / sort / filter / edit / pin -->
    <BuilderCard
      :title="t('plugin.builder.columnTitle')"
      :description="t('plugin.builder.columnDesc')"
    >
      <template #actions>
        <span class="builder-count">{{ t('plugin.builder.columnCount', { count: state.columns.length }) }}</span>
      </template>
      <div class="column-table">
        <div class="column-row column-head">
          <span class="col-cell center">
            <el-checkbox
              :model-value="allColumnsVisible"
              :indeterminate="someColumnsVisible"
              @change="toggleAllColumns"
            />
          </span>
          <span class="col-cell">{{ t('plugin.builder.col.name') }}</span>
          <span class="col-cell center">{{ t('plugin.builder.col.pinLeft') }}</span>
          <span class="col-cell center">{{ t('plugin.builder.col.pinRight') }}</span>
          <span class="col-cell center">{{ t('plugin.builder.col.sort') }}</span>
          <span class="col-cell center">{{ t('plugin.builder.col.filter') }}</span>
          <span class="col-cell center">{{ t('plugin.builder.col.edit') }}</span>
          <span class="col-cell">{{ t('plugin.builder.col.editType') }}</span>
          <span class="col-cell center">{{ t('plugin.builder.col.order') }}</span>
        </div>
        <div
          v-for="(column, index) in state.columns"
          :key="column.prop"
          class="column-row"
          draggable="true"
          @dragstart="onColumnDragStart(index)"
          @dragover.prevent
          @drop="onColumnDrop(index)"
        >
          <span class="col-cell center">
            <el-checkbox v-model="column.visible" />
          </span>
          <span class="col-cell col-name">
            <el-icon class="col-grip"><GripVertical /></el-icon>
            {{ column.label }}
          </span>
          <span class="col-cell center">
            <button
              type="button"
              class="pin-btn"
              :class="{ pinned: column.fixed === 'left' }"
              :disabled="!state.features.fixable"
              :title="t('plugin.builder.col.pinLeft')"
              @click="toggleFixed(column, 'left')"
            >
              <el-icon><ArrowLeftToLine /></el-icon>
            </button>
          </span>
          <span class="col-cell center">
            <button
              type="button"
              class="pin-btn"
              :class="{ pinned: column.fixed === 'right' }"
              :disabled="!state.features.fixable"
              :title="t('plugin.builder.col.pinRight')"
              @click="toggleFixed(column, 'right')"
            >
              <el-icon><ArrowRightToLine /></el-icon>
            </button>
          </span>
          <span class="col-cell center">
            <el-checkbox v-model="column.sortable" :disabled="!state.features.sortable" />
          </span>
          <span class="col-cell center">
            <el-checkbox v-model="column.filterable" :disabled="!state.features.filterable" />
          </span>
          <span class="col-cell center">
            <el-checkbox v-model="column.editable" :disabled="!state.features.editable" />
          </span>
          <span class="col-cell">
            <el-select
              v-model="column.editType"
              size="small"
              :disabled="!state.features.editable || !column.editable"
            >
              <el-option
                v-for="type in editTypes"
                :key="type"
                :label="t(`plugin.builder.editTypes.${type}`)"
                :value="type"
              />
            </el-select>
          </span>
          <span class="col-cell center">
            <button
              type="button"
              class="move-btn"
              :disabled="index === 0"
              :title="t('plugin.builder.col.moveUp')"
              @click="moveColumn(index, -1)"
            >
              <el-icon><ChevronUp /></el-icon>
            </button>
            <button
              type="button"
              class="move-btn"
              :disabled="index === state.columns.length - 1"
              :title="t('plugin.builder.col.moveDown')"
              @click="moveColumn(index, 1)"
            >
              <el-icon><ChevronDown /></el-icon>
            </button>
          </span>
        </div>
      </div>
    </BuilderCard>

    <!-- 3. Live preview: only the shared TablePlugin, no embedded search card -->
    <BuilderCard
      :title="t('plugin.builder.previewTitle')"
      :description="t('plugin.builder.previewDesc')"
    >
      <template #actions>
        <button type="button" class="mini-btn" @click="toggleLoading">
          {{ t('plugin.builder.loadingToggle') }}
        </button>
        <button type="button" class="mini-btn" @click="addSampleRow">
          {{ t('plugin.hub.importSample') }}
        </button>
      </template>
      <TablePlugin
        v-model:page="tablePage"
        v-model:page-size="state.pageSize"
        v-bind="state.features"
        :title="t('plugin.demo.table.title')"
        :columns="toTableColumns(state)"
        :data="allRows"
        :loading="tableLoading"
        :column-order="rules.columnOrder"
        :hidden-columns="rules.hiddenColumns"
        @search-toggle="onSearchToggle"
        @refresh="onRefresh"
        @selection-change="onSelectionChange"
        @cell-edit="onCellEdit"
        @filter-change="onFilterChange"
        @import="onImportRows"
        @export="onExportRows"
      />
    </BuilderCard>

    <!-- 4. Generated display rules (copied into page management) -->
    <BuilderCard
      :title="t('plugin.builder.codeTitle')"
      :description="t('plugin.builder.codeDesc')"
    >
      <template #actions>
        <button type="button" class="mini-btn" @click="openImportDialog">
          {{ t('plugin.builder.loadCode') }}
        </button>
        <button type="button" class="mini-btn primary" @click="copyCode">
          {{ t('plugin.builder.copy') }}
        </button>
      </template>
      <pre class="code-block"><code>{{ generatedCode }}</code></pre>
    </BuilderCard>

    <el-dialog v-model="importOpen" :title="t('plugin.builder.loadCodeTitle')" width="640px">
      <el-input
        v-model="importDraft"
        type="textarea"
        :rows="14"
        :placeholder="t('plugin.builder.loadCodePlaceholder')"
      />
      <template #footer>
        <el-button @click="importOpen = false">{{ t('plugin.table.cancel') }}</el-button>
        <el-button type="primary" @click="applyImportedCode">
          {{ t('plugin.table.confirm') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  ChevronDown,
  ChevronUp,
  GripVertical,
} from 'lucide-vue-next'
import BuilderCard from './BuilderCard.vue'
import TablePlugin from './TablePlugin.vue'
import type {
  BuilderColumn,
  TableBuilderState,
  TableDisplayRules,
  TableFeatureKey,
} from '../utils/table-builder'
import {
  applyRulesToBuilder,
  buildTableRules,
  createBuilderState,
  formatRulesCode,
  parseRulesCode,
  toTableColumns,
} from '../utils/table-builder'
import type { Row } from '../utils/table-utils'

const { t } = useI18n()

const props = defineProps<{
  rows: Row[]
  baseColumns: BuilderColumn[]
}>()

const EDIT_TYPES = ['input', 'number', 'select', 'date'] as const
const editTypes = EDIT_TYPES

const featureGroups: Array<{ label: string; items: TableFeatureKey[] }> = [
  {
    label: 'plugin.builder.groups.toolbar',
    items: [
      'showToolbar', 'useSearch', 'importable', 'exportable',
      'showClearFilter', 'refreshable', 'fullscreenable', 'showColumnSettings',
    ],
  },
  {
    label: 'plugin.builder.groups.columns',
    items: ['showIndex', 'showSelection', 'sortable', 'filterable', 'editable', 'fixable'],
  },
  {
    label: 'plugin.builder.groups.appearance',
    items: ['bordered', 'striped', 'segmented', 'paginate', 'showTotal', 'showPageSize'],
  },
]

const state = reactive<TableBuilderState>(
  createBuilderState(props.baseColumns, 'default'),
)

// Keep i18n labels/options in sync with language switches without losing user choices.
watch(
  () => props.baseColumns,
  (columns) => {
    for (const column of columns) {
      const existing = state.columns.find((item) => item.prop === column.prop)
      if (existing) {
        existing.label = column.label
        existing.options = column.options
        existing.minWidth = column.minWidth
        existing.align = column.align
        existing.ellipsis = column.ellipsis
      }
    }
  },
  { deep: true },
)

const setFeatures = (enabled: boolean) => {
  for (const group of featureGroups) {
    for (const key of group.items) state.features[key] = enabled
  }
}
const resetPreset = () => {
  const fresh = createBuilderState(props.baseColumns, 'default')
  Object.assign(state.features, fresh.features)
  state.pageSize = fresh.pageSize
  state.columns = fresh.columns
}

const allColumnsVisible = computed(() => state.columns.every((column) => column.visible))
const someColumnsVisible = computed(
  () => state.columns.some((column) => column.visible) && !allColumnsVisible.value,
)
const toggleAllColumns = (checked: unknown) => {
  for (const column of state.columns) column.visible = !!checked
}
const toggleFixed = (column: BuilderColumn, side: 'left' | 'right') => {
  column.fixed = column.fixed === side ? undefined : side
}
let dragIndex = -1
const onColumnDragStart = (index: number) => { dragIndex = index }
const onColumnDrop = (target: number) => {
  const from = dragIndex
  dragIndex = -1
  if (from < 0 || from === target) return
  const [moved] = state.columns.splice(from, 1)
  state.columns.splice(target, 0, moved)
}
const moveColumn = (index: number, delta: number) => {
  const target = index + delta
  if (target < 0 || target >= state.columns.length) return
  const [moved] = state.columns.splice(index, 1)
  state.columns.splice(target, 0, moved)
}

// ── Preview state & demo interactions ──────────────────────────────────────
const allRows = ref<Row[]>([...props.rows])
watch(() => props.rows, (rows) => { allRows.value = [...rows] })

const tablePage = ref(1)
const tableLoading = ref(false)
let refreshTimer: ReturnType<typeof setTimeout> | undefined

const rules = computed(() => buildTableRules(state, { title: t('plugin.demo.table.title') }))

const onSearchToggle = () => ElMessage.info(t('plugin.builder.searchCallHint'))
const onRefresh = () => {
  tableLoading.value = true
  if (refreshTimer) clearTimeout(refreshTimer)
  refreshTimer = setTimeout(() => {
    tableLoading.value = false
    ElMessage.success(t('plugin.hub.refreshed'))
  }, 500)
}
const toggleLoading = () => { tableLoading.value = !tableLoading.value }
const onSelectionChange = (rows: Row[]) => {
  if (rows.length > 0) ElMessage.info(t('plugin.hub.selectedRows', { count: rows.length }))
}
const onCellEdit = (payload: { prop: string; value: unknown }) => {
  ElMessage.success(t('plugin.hub.cellEdited', { prop: payload.prop, value: payload.value }))
}
const onFilterChange = (filters: Record<string, string[]>) => {
  const count = Object.values(filters).filter((values) => values.length > 0).length
  if (count > 0) ElMessage.info(t('plugin.hub.tableFiltered', { count }))
}
const onImportRows = (rows: Row[]) => {
  allRows.value = [...rows, ...allRows.value]
  ElMessage.success(t('plugin.table.imported', { count: rows.length }))
}
const onExportRows = (rows: Row[]) => {
  ElMessage.success(t('plugin.hub.tableExported', { count: rows.length }))
}
const addSampleRow = () => {
  const nextId = Math.max(...allRows.value.map((row) => Number(row.id) || 0)) + 1
  allRows.value = [
    {
      id: nextId,
      name: 'Shoes',
      category: 'Shoes',
      color: 'plum',
      product: 'Modern Marble Chips',
      price: 299.99,
      date: '2026-01-01 09:00:00',
    },
    ...allRows.value,
  ]
  ElMessage.success(t('plugin.hub.importSampleDone'))
}

// ── Code output ────────────────────────────────────────────────────────────
const generatedCode = computed(() => formatRulesCode(rules.value))
const copyCode = async () => {
  const text = generatedCode.value
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      document.body.removeChild(area)
    }
    ElMessage.success(t('plugin.builder.copied'))
  } catch {
    ElMessage.error(t('plugin.builder.copyFailed'))
  }
}

const importOpen = ref(false)
const importDraft = ref('')
const openImportDialog = () => {
  importDraft.value = formatRulesCode(rules.value)
  importOpen.value = true
}
const applyImportedCode = () => {
  const parsed = parseRulesCode(importDraft.value)
  if (!parsed) {
    ElMessage.error(t('plugin.builder.loadCodeFailed'))
    return
  }
  const next = applyRulesToBuilder(parsed, props.baseColumns)
  Object.assign(state.features, next.features)
  state.pageSize = next.pageSize
  state.columns = next.columns
  importOpen.value = false
  ElMessage.success(t('plugin.builder.loadCodeDone'))
}

const setRules = (next: TableDisplayRules) => {
  const parsed = applyRulesToBuilder(next, props.baseColumns)
  Object.assign(state.features, parsed.features)
  state.pageSize = parsed.pageSize
  state.columns = parsed.columns
}

defineExpose({
  getRules: () => rules.value,
  getCode: () => generatedCode.value,
  setRules,
})
</script>

<style scoped lang="scss">
.builder {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.mini-btn {
  padding: 6px 12px;
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius-sm);
  background: var(--amms-pref-panel);
  color: var(--amms-text-main);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.18s ease, color 0.18s ease, background-color 0.18s ease;

  &:hover {
    border-color: var(--amms-primary);
    color: var(--amms-primary);
  }

  &.primary {
    border-color: var(--amms-primary);
    background: var(--amms-primary);
    color: #ffffff;

    &:hover {
      opacity: 0.9;
      color: #ffffff;
    }
  }
}

.builder-count {
  font-size: 12px;
  color: var(--amms-text-muted);
}

.feature-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--amms-wb-divider);
}

.feature-group-label {
  flex-shrink: 0;
  width: 88px;
  padding-top: 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--amms-text-muted);
}

.feature-items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
}

.column-table {
  border: 1px solid var(--amms-wb-divider);
  border-radius: var(--amms-radius-sm);
  overflow-x: auto;
}

.column-row {
  display: grid;
  grid-template-columns: 48px minmax(140px, 1.4fr) 52px 52px 52px 52px 52px 130px 70px;
  align-items: center;
  min-width: 740px;
  min-height: 40px;
  border-bottom: 1px solid var(--amms-wb-divider);

  &:last-child {
    border-bottom: 0;
  }

  &:not(.column-head):hover {
    background: var(--amms-inset);
  }
}

.column-head {
  background: var(--amms-inset);
  font-size: 12px;
  font-weight: 600;
  color: var(--amms-text-secondary);
}

.col-cell {
  padding: 0 6px;
  font-size: 12px;
  color: var(--amms-text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &.center {
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

.col-name {
  display: flex;
  align-items: center;
  gap: 6px;
}

.col-grip {
  color: var(--amms-text-muted);
  cursor: grab;
}

.pin-btn,
.move-btn {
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

  &:hover:not(:disabled) {
    color: var(--amms-primary);
    background: color-mix(in srgb, var(--amms-primary) 10%, transparent);
  }

  &.pinned {
    color: var(--amms-primary);
    background: color-mix(in srgb, var(--amms-primary) 12%, transparent);
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}

.code-block {
  max-height: 320px;
  margin: 0;
  padding: 14px 16px;
  overflow: auto;
  border-radius: var(--amms-radius-sm);
  background: var(--amms-inset);
  color: var(--amms-text-main);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
}
</style>
