<template>
  <PluginCard
    class="tree-table-plugin"
    :class="{ 'is-bordered': bordered, 'is-striped': striped }"
    :fullscreen="fullscreen"
    no-padding
  >
    <template v-if="title || showToolbar" #title>
      <span class="tree-table-title">{{ title }}</span>
    </template>
    <template v-if="showToolbar" #actions>
      <el-button v-if="showAddButton" type="primary" size="small" :icon="Plus" @click="emit('add')">
        {{ t('plugin.treeTable.add') }}
      </el-button>
      <el-tooltip :content="t('plugin.treeTable.toggleExpand')" placement="top">
        <button
          type="button"
          class="tool-btn"
          :aria-label="t('plugin.treeTable.toggleExpand')"
          @click="toggleExpandAll"
        >
          <el-icon><ChevronsUpDown /></el-icon>
        </button>
      </el-tooltip>
      <el-tooltip :content="t('plugin.table.refresh')" placement="top">
        <button type="button" class="tool-btn" :aria-label="t('plugin.table.refresh')" @click="emit('refresh')">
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
            <el-checkbox :model-value="allChecked" :indeterminate="indeterminate" @change="toggleAll">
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
                :class="{ pinned: draftFixed[prop] === 'left' }"
                :title="t('plugin.table.pinLeft')"
                :aria-label="t('plugin.table.pinLeft')"
                @click="togglePin(prop, 'left')"
              >
                <el-icon><ArrowLeftToLine /></el-icon>
              </button>
              <button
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

    <div class="tree-table-wrap">
      <el-table
        ref="tableRef"
        :data="data"
        :row-key="rowKey"
        :border="bordered"
        :stripe="striped"
        :default-expand-all="expandedAll"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        class="tree-table-body"
        @row-click="onRowClick"
      >
        <el-table-column
          v-for="item in renderedColumns"
          :key="item.prop"
          :prop="item.prop"
          :label="item.label"
          :width="item.column?.width"
          :min-width="item.column?.minWidth"
          :align="item.column?.align"
          :fixed="item.fixed"
          :show-overflow-tooltip="item.column?.ellipsis && !item.column?.titleCell"
        >
          <template #default="{ row }">
            <div v-if="item.column?.titleCell" class="title-cell">
              <el-icon v-if="row.icon" class="title-icon"><component :is="row.icon" /></el-icon>
              <span class="title-text">{{ row[item.prop] }}</span>
              <span v-if="row.badge" class="title-badge">{{ row.badge }}</span>
            </div>
            <el-tag
              v-else-if="item.column?.tag"
              size="small"
              effect="light"
              :type="tagTone(item.column, row[item.prop])"
            >
              {{ row[item.prop] }}
            </el-tag>
            <span v-else>{{ row[item.prop] ?? '' }}</span>
          </template>
        </el-table-column>

        <el-table-column
          v-if="showActions"
          :label="t('plugin.treeTable.actions')"
          :width="actionsWidth"
          fixed="right"
          align="right"
        >
          <template #default="{ row }">
            <div class="row-actions">
              <button type="button" class="row-action primary" @click.stop="emit('addChild', row)">
                {{ t('plugin.treeTable.addChild') }}
              </button>
              <button type="button" class="row-action primary" @click.stop="emit('edit', row)">
                {{ t('plugin.treeTable.edit') }}
              </button>
              <button type="button" class="row-action danger" @click.stop="emit('remove', row)">
                {{ t('plugin.treeTable.delete') }}
              </button>
            </div>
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
  </PluginCard>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  ChevronsUpDown,
  GripVertical,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Plus,
  RotateCw,
  Settings,
} from 'lucide-vue-next'
import PluginCard from './PluginCard.vue'
import type { TagTone, TreeRowItem, TreeTableColumn } from '../types'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    title?: string
    columns?: TreeTableColumn[]
    data?: TreeRowItem[]
    rowKey?: string
    defaultExpandAll?: boolean
    bordered?: boolean
    striped?: boolean
    loading?: boolean
    showToolbar?: boolean
    showAddButton?: boolean
    showActions?: boolean
    actionsWidth?: number
  }>(),
  {
    title: '',
    columns: () => [],
    data: () => [],
    rowKey: 'id',
    defaultExpandAll: true,
    bordered: false,
    striped: false,
    loading: false,
    showToolbar: true,
    showAddButton: true,
    showActions: true,
    actionsWidth: 220,
  },
)

const emit = defineEmits<{
  add: []
  addChild: [row: TreeRowItem]
  edit: [row: TreeRowItem]
  remove: [row: TreeRowItem]
  refresh: []
  rowClick: [row: TreeRowItem]
}>()

const DEFAULT_TONES: Record<string, TagTone> = {
  菜单: 'primary',
  目录: 'info',
  按钮: 'danger',
  内嵌: 'success',
  外链: 'warning',
  Menu: 'primary',
  Directory: 'info',
  Button: 'danger',
  Inline: 'success',
  External: 'warning',
  已启用: 'success',
  已禁用: 'danger',
  Enabled: 'success',
  Disabled: 'danger',
  選單: 'primary',
  目錄: 'info',
  按鈕: 'danger',
  內嵌: 'success',
  外鏈: 'warning',
  已啟用: 'success',
}

const tagTone = (column: TreeTableColumn, value: unknown): TagTone =>
  column.tagMap?.[String(value)] ?? DEFAULT_TONES[String(value)] ?? 'info'

// ── Expand / fullscreen ────────────────────────────────────────────────────
const fullscreen = ref(false)
const expandedAll = ref(props.defaultExpandAll)
const tableRef = ref<{ store?: { states?: { expandRows?: { value: TreeRowItem[] } } } } | null>(null)

const toggleExpandAll = () => {
  expandedAll.value = !expandedAll.value
  const expandRows = tableRef.value?.store?.states?.expandRows
  if (expandRows) expandRows.value = expandedAll.value ? collectRows(props.data) : []
}
const collectRows = (rows: TreeRowItem[]): TreeRowItem[] =>
  rows.flatMap((row) => [row, ...(row.children ? collectRows(row.children) : [])])

const onRowClick = (row: TreeRowItem) => emit('rowClick', row)

// ── Column settings (visibility, order, fixed side) ────────────────────────
const settingsOpen = ref(false)
const labelOf = (prop: string) => props.columns.find((column) => column.prop === prop)?.label ?? prop
const defaultFixedOf = (prop: string) => {
  const fixed = props.columns.find((column) => column.prop === prop)?.fixed
  return fixed === 'left' || fixed === 'right' ? fixed : undefined
}

const columnOrder = ref<string[]>(props.columns.map((column) => column.prop))
const hidden = ref<string[]>([])
const fixedMap = reactive<Record<string, 'left' | 'right' | undefined>>(
  Object.fromEntries(props.columns.map((column) => [column.prop, defaultFixedOf(column.prop)])),
)
const draftOrder = ref<string[]>([])
const draftVisible = reactive<Record<string, boolean>>({})
const draftFixed = reactive<Record<string, 'left' | 'right' | undefined>>({})

watch(
  () => props.columns,
  (columns) => {
    const validProps = columns.map((column) => column.prop)
    const kept = columnOrder.value.filter((prop) => validProps.includes(prop))
    columnOrder.value = [...kept, ...validProps.filter((prop) => !kept.includes(prop))]
    hidden.value = hidden.value.filter((prop) => validProps.includes(prop))
    for (const prop of Object.keys(fixedMap)) {
      if (!validProps.includes(prop)) delete fixedMap[prop]
    }
    for (const prop of validProps) {
      if (!(prop in fixedMap)) fixedMap[prop] = defaultFixedOf(prop)
    }
  },
)

const initDraft = () => {
  draftOrder.value = [...columnOrder.value]
  for (const prop of columnOrder.value) {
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
  draftOrder.value = props.columns.map((column) => column.prop)
  for (const prop of draftOrder.value) {
    draftVisible[prop] = true
    draftFixed[prop] = defaultFixedOf(prop)
  }
}
const applyDraft = () => {
  columnOrder.value = [...draftOrder.value]
  hidden.value = draftOrder.value.filter((prop) => !draftVisible[prop])
  for (const prop of draftOrder.value) fixedMap[prop] = draftFixed[prop]
  settingsOpen.value = false
}

const renderedColumns = computed(() => {
  const rank = (fixed?: 'left' | 'right') => (fixed === 'left' ? 0 : fixed === 'right' ? 2 : 1)
  return columnOrder.value
    .filter((prop) => !hidden.value.includes(prop))
    .map((prop) => ({
      prop,
      label: labelOf(prop),
      column: props.columns.find((item) => item.prop === prop),
      fixed: fixedMap[prop],
    }))
    .sort((a, b) => rank(a.fixed) - rank(b.fixed))
})

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && fullscreen.value) fullscreen.value = false
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped lang="scss">
.tree-table-plugin {
  :deep(.plugin-card-body) {
    display: flex;
    flex-direction: column;
  }

  &.is-fullscreen :deep(.plugin-card-body) {
    overflow: auto;
  }
}

.tree-table-title {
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

  &:hover,
  &.active {
    color: var(--amms-primary);
    border-color: var(--amms-primary);
  }

  &.active {
    color: #ffffff;
    background: var(--amms-primary);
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

.tree-table-wrap {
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

.tree-table-body {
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
    border-right: 1px solid var(--amms-wb-divider);
  }

  :deep(th.el-table__cell:last-child) {
    border-right: 0;
  }

  :deep(.el-table__cell) {
    padding: 9px 0;
  }
}

.is-bordered .tree-table-body :deep(.el-table) {
  border: 1px solid var(--amms-wb-divider);
}

.title-cell {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.title-icon {
  color: var(--amms-text-secondary);
  font-size: 16px;
}

.title-text {
  font-weight: 500;
  color: var(--amms-text-main);
  white-space: nowrap;
}

.title-badge {
  padding: 1px 7px;
  border-radius: 10px;
  background: var(--amms-primary);
  color: #ffffff;
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
}

.row-actions {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.row-action {
  border: 0;
  background: transparent;
  padding: 0;
  font-size: 13px;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }

  &.primary {
    color: var(--amms-primary);
  }

  &.danger {
    color: var(--amms-danger, #ef4444);
  }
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
