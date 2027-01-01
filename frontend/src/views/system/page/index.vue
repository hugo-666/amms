<template>
  <div class="page-settings">
    <BuilderCard
      :title="t('plugin.pageSettings.pageList')"
      :description="t('plugin.pageSettings.pageListDesc')"
      class="page-list-card"
    >
      <div class="page-list">
        <button
          v-for="item in pages"
          :key="item.id"
          type="button"
          class="page-item"
          :class="{ active: selectedId === item.id, disabled: item.builtin }"
          @click="selectPage(item)"
        >
          <span class="page-item-name">{{ item.name }}</span>
          <code class="page-item-code">{{ item.code }}</code>
          <el-tag v-if="item.source === 'module'" size="small" type="primary" effect="plain">
            {{ t('plugin.pageSettings.fromModule') }}
          </el-tag>
          <el-tag v-else-if="item.builtin" size="small" type="info" effect="plain">
            {{ t('plugin.pageSettings.builtin') }}
          </el-tag>
          <el-tag v-else-if="item.version > item.publishedVersion" size="small" type="warning" effect="plain">
            {{ t('plugin.pageSettings.draft') }}
          </el-tag>
          <el-tag v-else-if="item.status === 'published'" size="small" type="success" effect="plain">
            {{ t('plugin.pageSettings.published') }}
          </el-tag>
          <el-tag v-else size="small" type="info" effect="plain">
            {{ t('plugin.pageSettings.unpublished') }}
          </el-tag>
        </button>
      </div>
    </BuilderCard>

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
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Clock, FileText, Upload, View } from 'lucide-vue-next'
import BuilderCard from '@/plugins/components/BuilderCard.vue'
import TableBuilder from '@/plugins/components/TableBuilder.vue'
import type { TableDisplayRules } from '@/plugins/utils/table-builder'
import { pageConfigService } from '@/services/page-config'
import type { PageItem, PageLayout, PageVersionItem, PresetItem } from '@/types/page-config'

const { t } = useI18n()
const router = useRouter()

const pages = ref<PageItem[]>([])
const presets = ref<PresetItem[]>([])
const versions = ref<PageVersionItem[]>([])
const selectedId = ref<number | null>(null)
const presetId = ref<number | null>(null)
const versionsOpen = ref(false)
const builderRef = ref<{ getRules: () => TableDisplayRules; setRules: (r: TableDisplayRules) => void } | null>(null)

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
    const [nextPages, nextPresets] = await Promise.all([
      pageConfigService.pageList(),
      pageConfigService.presetList('table'),
    ])
    pages.value = nextPages
    presets.value = nextPresets
    if (!selectedId.value || !nextPages.some((item) => item.id === selectedId.value)) {
      const first = nextPages.find((item) => !item.builtin) ?? nextPages[0]
      if (first) await selectPage(first)
    }
  } catch {
    ElMessage.error(t('plugin.pageSettings.loadFailed'))
  }
}

async function selectPage(page: PageItem): Promise<void> {
  selectedId.value = page.id
  const rules = tableRulesOf(page)
  presetId.value = rules ? (parseLayout(page.layoutJson).items[0]?.presetId ?? null) : null
  if (rules) {
    await nextTick()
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
</script>

<style scoped lang="scss">
.page-settings {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.page-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 70vh;
  overflow-y: auto;
}

.page-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 9px 10px;
  border: 1px solid transparent;
  border-radius: var(--amms-radius-sm);
  background: transparent;
  text-align: left;
  cursor: pointer;

  &:hover {
    background: var(--amms-inset);
  }

  &.active {
    border-color: var(--amms-primary);
    background: color-mix(in srgb, var(--amms-primary) 8%, transparent);
  }

  &.disabled {
    opacity: 0.75;
  }
}

.page-item-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 500;
  color: var(--amms-text-main);
}

.page-item-code {
  font-size: 11px;
  color: var(--amms-text-muted);
}

.settings-main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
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
