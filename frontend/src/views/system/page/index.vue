<template>
  <div class="page-settings">
    <aside
      v-show="!listCollapsed"
      ref="listCardRef"
      class="page-tree-card"
      :style="{ width: `${listWidth}px` }"
    >
      <div class="page-tree-head">
        <span class="page-tree-title">{{ t('plugin.pageSettings.pageList') }}</span>
      </div>
      <div class="page-tree-body">
        <el-input
          v-model="keyword"
          class="page-tree-search"
          :placeholder="t('plugin.pageSettings.searchPlaceholder')"
          :prefix-icon="Search"
          clearable
        />
        <el-tree
          ref="treeRef"
          class="page-tree"
          :data="treeData"
          :props="treeProps"
          node-key="key"
          default-expand-all
          highlight-current
          :filter-node-method="filterNode"
          @node-click="onNodeClick"
        />
      </div>
      <button
        type="button"
        class="page-tree-collapse"
        :title="t('plugin.pageSettings.collapse')"
        :aria-label="t('plugin.pageSettings.collapse')"
        @click="listCollapsed = true"
      >
        <ChevronLeft :size="14" />
      </button>
      <div
        class="page-tree-resizer"
        role="separator"
        aria-orientation="vertical"
        :aria-label="t('plugin.pageSettings.resizeList')"
        @mousedown="startListResize"
      />
    </aside>
    <button
      v-show="listCollapsed"
      type="button"
      class="page-tree-expand"
      :title="t('plugin.pageSettings.expand')"
      :aria-label="t('plugin.pageSettings.expand')"
      @click="listCollapsed = false"
    >
      <ChevronRight :size="14" />
    </button>

    <div v-if="selected" class="settings-main">
      <BuilderCard :title="selected.name" :description="t('plugin.pageSettings.ruleDesc')">
        <template #actions>
          <el-button size="small" :icon="View" @click="previewPage">
            {{ t('plugin.pageSettings.preview') }}
          </el-button>
          <el-button size="small" :icon="Clock" @click="openVersions">
            {{ t('plugin.pageSettings.versions') }}
          </el-button>
          <el-button
            size="small"
            :icon="FileText"
            :disabled="selected.builtin || !builderRef"
            @click="saveDraft"
          >
            {{ t('plugin.pageSettings.saveDraft') }}
          </el-button>
          <el-button
            size="small"
            type="primary"
            :icon="Upload"
            :disabled="selected.builtin || !builderRef"
            @click="publishPage"
          >
            {{ t('plugin.pageSettings.publish') }}
          </el-button>
        </template>
        <div class="page-meta">
          <span>{{ t('plugin.pageSettings.version') }} {{ selected.version }}</span>
          <span>{{ t('plugin.pageSettings.publishedVersion') }} {{ selected.publishedVersion }}</span>
          <span v-if="selected.builtin" class="meta-hint">{{ t('plugin.pageSettings.builtinHint') }}</span>
        </div>
      </BuilderCard>

      <BuilderCard
        :title="t('plugin.pageSettings.presetTitle')"
        :description="t('plugin.pageSettings.presetDesc')"
      >
        <div class="preset-list">
          <button
            v-for="preset in presets"
            :key="preset.id"
            type="button"
            class="preset-item"
            :class="{ active: presetId === preset.id }"
            :disabled="selected.builtin"
            @click="applyPreset(preset)"
          >
            <span class="preset-name">{{ preset.name }}</span>
            <span class="preset-key">{{ preset.pluginKey }}</span>
          </button>
        </div>
      </BuilderCard>

      <TableBuilder
        v-if="!selected.builtin"
        ref="builderRef"
        :rows="demoRows"
        :base-columns="builderColumns"
      />
    </div>

    <el-dialog v-model="versionsOpen" :title="t('plugin.pageSettings.versions')" width="680px">
      <el-table :data="versions" size="small" empty-text="—">
        <el-table-column prop="version" :label="t('plugin.pageSettings.version')" width="90" />
        <el-table-column prop="status" :label="t('plugin.pageSettings.status')" width="120" />
        <el-table-column prop="operator" :label="t('plugin.pageSettings.operator')" width="120" />
        <el-table-column prop="changeNote" :label="t('plugin.pageSettings.changeNote')" />
        <el-table-column :label="t('plugin.pageSettings.createdAt')" width="170">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column :label="t('plugin.pageSettings.rollback')" width="100">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="rollback(row.version)">
              {{ t('plugin.pageSettings.rollback') }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { ChevronLeft, ChevronRight, Clock, FileText, Search, Upload, View } from 'lucide-vue-next'
import BuilderCard from '@/plugins/components/BuilderCard.vue'
import TableBuilder from '@/plugins/components/TableBuilder.vue'
import type { TableDisplayRules } from '@/plugins/utils/table-builder'
import { pageConfigService } from '@/services/page-config'
import type { MenuNode, PageItem, PageLayout, PageVersionItem, PresetItem } from '@/types/page-config'

interface PageTreeNode {
  key: string
  label: string
  code: string | null
  pageId: number | null
  children?: PageTreeNode[]
}

const LIST_WIDTH_KEY = 'amms-page-list-width'
const LIST_MIN_WIDTH = 200
const LIST_MAX_WIDTH = 420

const { t, te } = useI18n()
const router = useRouter()

const menus = ref<MenuNode[]>([])
const pages = ref<PageItem[]>([])
const presets = ref<PresetItem[]>([])
const versions = ref<PageVersionItem[]>([])
const selectedId = ref<number | null>(null)
const presetId = ref<number | null>(null)
const versionsOpen = ref(false)
const builderRef = ref<{ getRules: () => TableDisplayRules; setRules: (r: TableDisplayRules) => void } | null>(null)

const keyword = ref('')
const listCollapsed = ref(false)
const listCardRef = ref<HTMLElement | null>(null)
const treeRef = ref<{
  filter: (value: string) => void
  setCurrentKey: (key: string | null, shouldAutoExpandParent?: boolean) => void
} | null>(null)
const listWidth = ref(loadStoredWidth() ?? 240)
const hasStoredWidth = loadStoredWidth() !== null
let listResizeStartX = 0
let listResizeStartWidth = 0
let measureCanvas: HTMLCanvasElement | null = null

const treeProps = { label: 'label', children: 'children' }
const pageKey = (id: number): string => `page-${id}`

/** Resolve a menu label in the active UI language, falling back to its stored name. */
function menuLabel(menu: MenuNode): string {
  if (menu.i18nKey) {
    const key = `menu.${menu.i18nKey}`
    if (te(key)) return t(key)
  }
  return menu.name
}

const treeData = computed<PageTreeNode[]>(() => {
  const byMenuId = new Map<number, PageItem>()
  for (const page of pages.value) {
    if (page.menuId != null) byMenuId.set(page.menuId, page)
  }
  const byCode = new Map(pages.value.map((page) => [page.code, page]))
  const linked = new Set<number>()

  const build = (nodes: MenuNode[]): PageTreeNode[] => {
    const result: PageTreeNode[] = []
    for (const menu of nodes) {
      const page = byMenuId.get(menu.id) ?? byCode.get(menu.code)
      if (page) linked.add(page.id)
      const children = build(menu.children ?? [])
      if (!page && !children.length) continue
      result.push({
        key: page ? pageKey(page.id) : `menu-${menu.id}`,
        label: menuLabel(menu),
        code: menu.code,
        pageId: page ? page.id : null,
        ...(children.length ? { children } : {}),
      })
    }
    return result
  }

  const roots = build(menus.value)
  const orphans = pages.value.filter((page) => !linked.has(page.id))
  if (orphans.length) {
    roots.push({
      key: 'ungrouped',
      label: t('plugin.pageSettings.ungrouped'),
      code: null,
      pageId: null,
      children: orphans.map((page) => ({
        key: pageKey(page.id),
        label: page.name,
        code: page.code,
        pageId: page.id,
      })),
    })
  }
  return roots
})

const selectedKey = computed(() => (selectedId.value != null ? pageKey(selectedId.value) : null))
const selected = computed(() => pages.value.find((item) => item.id === selectedId.value) ?? null)

const builderColumns = computed(() => [
  { prop: 'name', label: t('plugin.demo.table.colName'), minWidth: 130, visible: true, sortable: true, editable: true, editType: 'input' as const },
  { prop: 'category', label: t('plugin.demo.table.colCategory'), minWidth: 120, visible: true, sortable: true, filterable: true, editable: true, editType: 'select' as const },
  { prop: 'color', label: t('plugin.demo.table.colColor'), minWidth: 110, visible: true, filterable: true, editable: true, editType: 'select' as const },
  { prop: 'product', label: t('plugin.demo.table.colProduct'), minWidth: 160, visible: true, editable: true, editType: 'input' as const },
  { prop: 'price', label: t('plugin.demo.table.colPrice'), minWidth: 110, visible: true, sortable: true, editable: true, editType: 'number' as const },
  { prop: 'date', label: t('plugin.demo.table.colDate'), minWidth: 160, visible: true, sortable: true, editable: true, editType: 'date' as const },
])

const demoRows = Array.from({ length: 24 }, (_, index) => ({
  id: index + 1,
  name: ['Shoes', 'Shirts', 'Jackets', 'Coats', 'Hats'][index % 5],
  category: ['Clothing', 'Accessories', 'Shoes'][index % 3],
  color: ['plum', 'cyan', 'amber', 'slate'][index % 4],
  product: ['Modern Marble Chips', 'Classic Linen', 'Urban Series'][index % 3],
  price: Number((120 + index * 13.5).toFixed(2)),
  date: `2026-01-${String((index % 28) + 1).padStart(2, '0')} 09:00:00`,
}))

function loadStoredWidth(): number | null {
  try {
    const raw = localStorage.getItem(LIST_WIDTH_KEY)
    if (!raw) return null
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) return null
    return Math.min(LIST_MAX_WIDTH, Math.max(LIST_MIN_WIDTH, Math.round(parsed)))
  } catch {
    return null
  }
}

function measureTextWidth(text: string, font: string): number {
  if (!measureCanvas) measureCanvas = document.createElement('canvas')
  const ctx = measureCanvas.getContext('2d')
  if (!ctx) return text.length * 8
  ctx.font = font
  return ctx.measureText(text).width
}

/** Default panel width that fits the longest menu label without truncation. */
function computeListWidth(nodes: PageTreeNode[]): number {
  const font = '13px "Helvetica Neue", Helvetica, "PingFang SC", "Microsoft YaHei", Arial, sans-serif'
  let max = 0
  const walk = (list: PageTreeNode[], depth: number): void => {
    for (const node of list) {
      // depth indent + expand caret + label, then card paddings / scrollbar allowance.
      const content = depth * 18 + 26 + measureTextWidth(node.label, font)
      max = Math.max(max, content)
      if (node.children?.length) walk(node.children, depth + 1)
    }
  }
  walk(nodes, 0)
  return Math.round(Math.min(LIST_MAX_WIDTH, Math.max(LIST_MIN_WIDTH, max + 44)))
}

/** Measure rendered labels (scrollWidth includes the ellipsized remainder) so nothing is clipped. */
function measureListWidthFromDom(): number | null {
  const card = listCardRef.value
  if (!card) return null
  const cardRect = card.getBoundingClientRect()
  if (cardRect.width <= 0) return null
  const labels = card.querySelectorAll<HTMLElement>('.page-tree .el-tree-node__label')
  if (!labels.length) return null
  let required = 0
  labels.forEach((label) => {
    const rect = label.getBoundingClientRect()
    if (rect.width <= 0) return
    required = Math.max(required, rect.left - cardRect.left + label.scrollWidth)
  })
  if (required <= 0) return null
  // .page-tree-body right padding (12) + card border (1) + room for the tree scrollbar (14)
  return Math.round(Math.min(LIST_MAX_WIDTH, Math.max(LIST_MIN_WIDTH, required + 27)))
}

async function applyDefaultListWidth(): Promise<void> {
  listWidth.value = computeListWidth(treeData.value)
  await nextTick()
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  const measured = measureListWidthFromDom()
  if (measured != null) listWidth.value = measured
}

function onListResizeMove(event: MouseEvent): void {
  const next = listResizeStartWidth + event.clientX - listResizeStartX
  listWidth.value = Math.round(Math.min(LIST_MAX_WIDTH, Math.max(LIST_MIN_WIDTH, next)))
}

function stopListResize(): void {
  document.removeEventListener('mousemove', onListResizeMove)
  document.removeEventListener('mouseup', stopListResize)
  document.body.classList.remove('is-resizing-page-list')
  try {
    localStorage.setItem(LIST_WIDTH_KEY, String(listWidth.value))
  } catch {
    // Storage may be unavailable (private mode); resizing still works for this session.
  }
}

function startListResize(event: MouseEvent): void {
  event.preventDefault()
  listResizeStartX = event.clientX
  listResizeStartWidth = listWidth.value
  document.addEventListener('mousemove', onListResizeMove)
  document.addEventListener('mouseup', stopListResize)
  document.body.classList.add('is-resizing-page-list')
}

const filterNode = (value: string, data: Record<string, unknown>): boolean => {
  const term = value.trim().toLowerCase()
  if (!term) return true
  return (
    String(data.label ?? '').toLowerCase().includes(term) ||
    String(data.code ?? '').toLowerCase().includes(term)
  )
}

watch(keyword, (value) => {
  treeRef.value?.filter(value.trim())
})

function onNodeClick(data: PageTreeNode): void {
  if (data.pageId == null) {
    // Directory node: keep the highlight on the current page without re-expanding the toggled directory.
    void nextTick(() => treeRef.value?.setCurrentKey(selectedKey.value, false))
    return
  }
  const page = pages.value.find((item) => item.id === data.pageId)
  if (page) void selectPage(page)
}

function parseLayout(json: string | null): PageLayout {
  if (!json) return { items: [] }
  try {
    const parsed = JSON.parse(json) as PageLayout
    return parsed && Array.isArray(parsed.items) ? parsed : { items: [] }
  } catch {
    return { items: [] }
  }
}

function tableRulesOf(page: PageItem): TableDisplayRules | null {
  const item = parseLayout(page.layoutJson).items.find((entry) => entry.key === 'table')
  return item ? (item.rules as TableDisplayRules) : null
}

async function load(): Promise<void> {
  try {
    const [nextPages, nextPresets, nextMenus] = await Promise.all([
      pageConfigService.pageList(),
      pageConfigService.presetList('table'),
      pageConfigService.menuTree().catch(() => [] as MenuNode[]),
    ])
    menus.value = nextMenus
    pages.value = nextPages
    presets.value = nextPresets
    if (!selectedId.value || !nextPages.some((item) => item.id === selectedId.value)) {
      const first = nextPages.find((item) => !item.builtin) ?? nextPages[0]
      if (first) await selectPage(first)
    }
    await nextTick()
    if (!hasStoredWidth && treeData.value.length) await applyDefaultListWidth()
    if (keyword.value) treeRef.value?.filter(keyword.value.trim())
    treeRef.value?.setCurrentKey(selectedKey.value)
  } catch {
    ElMessage.error(t('plugin.pageSettings.loadFailed'))
  }
}

async function selectPage(page: PageItem): Promise<void> {
  selectedId.value = page.id
  const rules = tableRulesOf(page)
  presetId.value = rules ? (parseLayout(page.layoutJson).items[0]?.presetId ?? null) : null
  await nextTick()
  treeRef.value?.setCurrentKey(pageKey(page.id))
  if (rules) {
    builderRef.value?.setRules(rules)
  }
}

function applyPreset(preset: PresetItem): void {
  try {
    const rules = JSON.parse(preset.configJson) as TableDisplayRules
    presetId.value = preset.id
    builderRef.value?.setRules(rules)
  } catch {
    ElMessage.error(t('plugin.pageSettings.invalidPreset'))
  }
}

async function saveDraft(): Promise<void> {
  if (!selected.value || !builderRef.value) return
  const rules = builderRef.value.getRules()
  const layout: PageLayout = { items: [{ key: 'table', presetId: presetId.value, rules: rules as unknown as Record<string, unknown> }] }
  try {
    await pageConfigService.pageSaveDraft(selected.value.id, JSON.stringify(layout))
    await load()
    ElMessage.success(t('plugin.pageSettings.draftSaved'))
  } catch {
    ElMessage.error(t('plugin.pageSettings.saveFailed'))
  }
}

async function publishPage(): Promise<void> {
  if (!selected.value || !builderRef.value) return
  await saveDraft()
  const current = pages.value.find((item) => item.id === selected.value?.id)
  if (!current) return
  try {
    await pageConfigService.pagePublish(current.id)
    await load()
    ElMessage.success(t('plugin.pageSettings.publishedDone'))
  } catch {
    ElMessage.error(t('plugin.pageSettings.publishFailed'))
  }
}

async function openVersions(): Promise<void> {
  if (!selected.value) return
  try {
    versions.value = await pageConfigService.pageVersions(selected.value.id)
    versionsOpen.value = true
  } catch {
    ElMessage.error(t('plugin.pageSettings.loadFailed'))
  }
}

async function rollback(version: number): Promise<void> {
  if (!selected.value) return
  try {
    await pageConfigService.pageRollback(selected.value.id, version)
    await load()
    await openVersions()
    ElMessage.success(t('plugin.pageSettings.rollbackDone'))
  } catch {
    ElMessage.error(t('plugin.pageSettings.rollbackFailed'))
  }
}

function previewPage(): void {
  if (selected.value) void router.push(`/p/${selected.value.code}`)
}

function formatTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

onMounted(() => void load())

onBeforeUnmount(() => {
  stopListResize()
})
</script>

<style scoped lang="scss">
.page-settings {
  display: flex;
  align-items: stretch;
  gap: 12px;
  min-height: 100%;
}

.page-tree-card {
  position: relative;
  flex: 0 0 auto;
  min-width: 200px;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius);
}

.page-tree-head {
  flex: 0 0 auto;
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--amms-border);
}

.page-tree-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--amms-text-main);
}

.page-tree-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  overflow: hidden;
}

.page-tree-search {
  width: 100%;

  :deep(.el-input__wrapper) {
    padding: 3px 12px;
    background: var(--amms-inset);
    border-radius: 8px;
    box-shadow: none;
  }

  :deep(.el-input__prefix) {
    color: var(--amms-text-muted);
  }
}

.page-tree {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: transparent;
  color: var(--amms-text-main);
  --el-tree-node-hover-bg-color: var(--amms-inset);

  :deep(.el-tree-node__content) {
    height: 32px;
    border-radius: var(--amms-radius-sm);
    font-size: 13px;
    color: var(--amms-text-main);
  }

  :deep(.el-tree-node__expand-icon) {
    color: var(--amms-text-muted);
  }

  :deep(.el-tree-node:focus > .el-tree-node__content) {
    background: transparent;
  }

  :deep(.el-tree-node.is-current > .el-tree-node__content) {
    background: color-mix(in srgb, var(--amms-primary) 12%, transparent);
    color: var(--amms-primary);
    font-weight: 500;

    // Element Plus wraps labels in .el-text, which carries its own text color.
    .el-tree-node__label {
      color: inherit;
    }
  }
}

.page-tree-collapse,
.page-tree-expand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 48px;
  padding: 0;
  color: var(--amms-primary);
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-border);
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;

  &:hover {
    background: var(--amms-inset);
    border-color: var(--amms-primary);
  }
}

.page-tree-collapse {
  position: absolute;
  top: 50%;
  right: -10px;
  z-index: 4;
  transform: translateY(-50%);
}

.page-tree-expand {
  flex: 0 0 18px;
  align-self: center;
  margin-left: -6px;
}

.page-tree-resizer {
  position: absolute;
  top: 0;
  right: -4px;
  bottom: 0;
  z-index: 3;
  width: 8px;
  cursor: col-resize;

  &::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 3px;
    width: 2px;
    background: transparent;
    transition: background-color 0.15s ease;
  }

  &:hover::after {
    background: var(--amms-primary);
  }
}

:global(body.is-resizing-page-list) {
  cursor: col-resize;
  user-select: none;
}

.settings-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.page-meta {
  display: flex;
  align-items: center;
  gap: 18px;
  font-size: 12px;
  color: var(--amms-text-secondary);
}

.meta-hint {
  color: var(--amms-text-muted);
}

.preset-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.preset-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 160px;
  padding: 10px 14px;
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius-sm);
  background: var(--amms-pref-panel);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.18s ease;

  &:hover:not(:disabled),
  &.active {
    border-color: var(--amms-primary);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.preset-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--amms-text-main);
}

.preset-key {
  font-size: 11px;
  color: var(--amms-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
</style>
