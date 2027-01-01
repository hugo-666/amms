<template>
  <div class="module-hub">
    <BuilderCard :title="t('plugin.moduleHub.title')" :description="t('plugin.moduleHub.desc')">
      <template #actions>
        <el-button size="small" :icon="RefreshCw" @click="load">{{ t('plugin.moduleHub.refresh') }}</el-button>
      </template>

      <el-tabs v-model="activeTab" class="hub-tabs">
        <el-tab-pane :label="t('plugin.moduleHub.catalog')" name="catalog">
          <p class="hub-hint">{{ t('plugin.moduleHub.selectHint') }}</p>
          <div class="module-grid">
            <div v-for="mod in modules" :key="mod.id" class="module-card">
              <div class="module-head">
                <div class="module-info">
                  <div class="module-title-row">
                    <span class="module-name">{{ mod.name }}</span>
                    <el-tag size="small" effect="plain">v{{ mod.version }}</el-tag>
                    <el-tag size="small" :type="mod.status === 'published' ? 'success' : 'info'" effect="plain">
                      {{ mod.status === 'published' ? t('plugin.moduleHub.published') : t('plugin.moduleHub.draft') }}
                    </el-tag>
                    <el-tag v-if="mod.subscribed" size="small" type="primary" effect="plain">
                      {{ t('plugin.moduleHub.subscribed') }}
                    </el-tag>
                  </div>
                  <div class="module-desc">{{ mod.description || mod.code }}</div>
                </div>
                <div v-if="canSubscribe" class="module-actions">
                  <el-button
                    size="small"
                    type="primary"
                    :disabled="mod.status !== 'published'"
                    @click="saveSubscription(mod)"
                  >
                    {{ mod.subscribed ? t('plugin.moduleHub.updateSelection') : t('plugin.moduleHub.subscribe') }}
                  </el-button>
                  <el-button
                    v-if="mod.subscribed"
                    size="small"
                    type="danger"
                    plain
                    @click="removeSubscription(mod)"
                  >
                    {{ t('plugin.moduleHub.unsubscribe') }}
                  </el-button>
                </div>
              </div>
              <div v-if="mod.components.length" class="component-list">
                <label v-for="comp in mod.components" :key="comp.id" class="component-option">
                  <el-checkbox v-model="selection[comp.id]" />
                  <span class="component-name">{{ comp.name }}</span>
                  <code>/p/{{ comp.pageCode }}</code>
                  <code v-if="comp.permission" class="component-perm">{{ comp.permission }}</code>
                </label>
              </div>
              <div v-else class="hub-empty">{{ t('plugin.moduleHub.noComponents') }}</div>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane v-if="canManage" :label="t('plugin.moduleHub.builder')" name="builder">
          <div class="builder-layout">
            <div class="builder-side">
              <div class="side-head">
                <span>{{ t('plugin.moduleHub.modules') }}</span>
                <el-button size="small" type="primary" :icon="Plus" @click="openModuleDialog()">
                  {{ t('plugin.moduleHub.newModule') }}
                </el-button>
              </div>
              <div class="side-list">
                <button
                  v-for="mod in modules"
                  :key="mod.id"
                  type="button"
                  class="side-item"
                  :class="{ active: activeModuleId === mod.id }"
                  @click="activeModuleId = mod.id"
                >
                  <span>{{ mod.name }}</span>
                  <code>{{ mod.code }}</code>
                </button>
              </div>
            </div>

            <div class="builder-main">
              <template v-if="activeModule">
                <div class="builder-head">
                  <div>
                    <div class="builder-title">{{ activeModule.name }} <code>{{ activeModule.code }}</code></div>
                    <div class="hub-hint">
                      {{ t('plugin.moduleHub.versionLabel') }} {{ activeModule.version }} ·
                      {{ activeModule.status === 'published' ? t('plugin.moduleHub.published') : t('plugin.moduleHub.draft') }}
                    </div>
                  </div>
                  <div class="builder-actions">
                    <el-button size="small" @click="openModuleDialog(activeModule)">
                      {{ t('plugin.menuSettings.edit') }}
                    </el-button>
                    <el-button size="small" type="primary" :icon="Upload" @click="publishModule(activeModule)">
                      {{ t('plugin.moduleHub.publishModule') }}
                    </el-button>
                    <el-button
                      size="small"
                      type="danger"
                      plain
                      :disabled="activeModule.subscribed"
                      @click="deleteModule(activeModule)"
                    >
                      {{ t('plugin.menuSettings.delete') }}
                    </el-button>
                  </div>
                </div>

                <div class="component-head">
                  <span>{{ t('plugin.moduleHub.components') }}</span>
                  <el-button size="small" type="primary" :icon="Plus" @click="openComponentDialog()">
                    {{ t('plugin.moduleHub.addComponent') }}
                  </el-button>
                </div>
                <el-table :data="activeModule.components" size="small" border>
                  <el-table-column prop="name" :label="t('plugin.menuSettings.name')" min-width="160" />
                  <el-table-column prop="code" :label="t('plugin.menuSettings.code')" min-width="140" />
                  <el-table-column prop="pageCode" :label="t('plugin.moduleHub.pageCode')" min-width="150">
                    <template #default="{ row }"><code>/p/{{ row.pageCode }}</code></template>
                  </el-table-column>
                  <el-table-column prop="permission" :label="t('plugin.menuSettings.permission')" min-width="180">
                    <template #default="{ row }"><code v-if="row.permission">{{ row.permission }}</code><span v-else class="muted">—</span></template>
                  </el-table-column>
                  <el-table-column :label="t('plugin.menuSettings.actions')" width="140" fixed="right">
                    <template #default="{ row }">
                      <el-button link type="primary" size="small" @click="openComponentDialog(row)">
                        {{ t('plugin.menuSettings.edit') }}
                      </el-button>
                      <el-button link type="danger" size="small" @click="deleteComponent(row)">
                        {{ t('plugin.menuSettings.delete') }}
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </template>
              <div v-else class="hub-empty">{{ t('plugin.moduleHub.noComponents') }}</div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </BuilderCard>

    <el-dialog
      v-model="moduleDialog"
      :title="editingModuleId ? t('plugin.moduleHub.editModule') : t('plugin.moduleHub.newModule')"
      width="520px"
    >
      <el-form label-width="110px" size="small">
        <el-form-item :label="t('plugin.menuSettings.code')">
          <el-input v-model="moduleForm.code" :disabled="!!editingModuleId" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.name')">
          <el-input v-model="moduleForm.name" />
        </el-form-item>
        <el-form-item :label="t('plugin.moduleHub.description')">
          <el-input v-model="moduleForm.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.icon')">
          <el-input v-model="moduleForm.icon" />
        </el-form-item>
        <el-form-item :label="t('plugin.moduleHub.category')">
          <el-input v-model="moduleForm.category" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="moduleDialog = false">{{ t('plugin.table.cancel') }}</el-button>
        <el-button type="primary" @click="submitModule">{{ t('plugin.table.confirm') }}</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="componentDialog"
      :title="editingComponentId ? t('plugin.moduleHub.editComponent') : t('plugin.moduleHub.addComponent')"
      width="620px"
    >
      <el-form label-width="120px" size="small">
        <el-form-item :label="t('plugin.menuSettings.code')">
          <el-input v-model="componentForm.code" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.name')">
          <el-input v-model="componentForm.name" />
        </el-form-item>
        <el-form-item :label="t('plugin.moduleHub.pageCode')">
          <el-input v-model="componentForm.pageCode" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.icon')">
          <el-input v-model="componentForm.icon" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.permission')">
          <el-input v-model="componentForm.permission" />
        </el-form-item>
        <el-form-item :label="t('plugin.menuSettings.sort')">
          <el-input-number v-model="componentForm.sort" :min="0" :max="999" />
        </el-form-item>
        <el-form-item :label="t('plugin.moduleHub.layoutRules')">
          <div class="layout-rules-field">
            <el-button size="small" :icon="Settings2" @click="rulesDialog = true">
              {{ t('plugin.moduleHub.generateRules') }}
            </el-button>
            <el-input v-model="componentForm.layoutJson" type="textarea" :rows="5" class="rules-input" />
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="componentDialog = false">{{ t('plugin.table.cancel') }}</el-button>
        <el-button type="primary" @click="submitComponent">{{ t('plugin.table.confirm') }}</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="rulesDialog" :title="t('plugin.moduleHub.generateRules')" width="900px" top="5vh">
      <TableBuilder ref="rulesBuilderRef" :rows="demoRows" :base-columns="demoColumns" />
      <template #footer>
        <el-button @click="rulesDialog = false">{{ t('plugin.table.cancel') }}</el-button>
        <el-button type="primary" @click="applyRules">{{ t('plugin.moduleHub.applyRules') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Plus, RefreshCw, Settings2, Upload } from 'lucide-vue-next'
import BuilderCard from '@/plugins/components/BuilderCard.vue'
import TableBuilder from '@/plugins/components/TableBuilder.vue'
import { pageConfigService } from '@/services/page-config'
import { useMenuStore } from '@/stores/menu'
import { usePermissionStore } from '@/stores/permission'
import type { BuilderColumn } from '@/plugins/utils/table-builder'
import type { ModuleComponentItem, ModuleItem } from '@/types/page-config'

const { t } = useI18n()
const permissionStore = usePermissionStore()
const menuStore = useMenuStore()
const canManage = computed(() => permissionStore.hasPermission('market:module:manage'))
const canSubscribe = computed(() => permissionStore.hasPermission('market:module:subscribe'))
const activeTab = ref('catalog')
const modules = ref<ModuleItem[]>([])
const selection = reactive<Record<number, boolean>>({})
const activeModuleId = ref<number | null>(null)

const moduleDialog = ref(false)
const editingModuleId = ref<number | null>(null)
const moduleForm = reactive({ code: '', name: '', description: '', icon: '', category: '' })

const componentDialog = ref(false)
const editingComponentId = ref<number | null>(null)
const componentForm = reactive({
  code: '', name: '', pageCode: '', icon: '', permission: '',
  layoutJson: '{"items":[{"key":"table","rules":{}}]}', sort: 0,
})
const rulesDialog = ref(false)
const rulesBuilderRef = ref<InstanceType<typeof TableBuilder> | null>(null)

const demoColumns: BuilderColumn[] = [
  { prop: 'name', label: 'Name', visible: true, sortable: true },
  { prop: 'category', label: 'Category', visible: true },
  { prop: 'date', label: 'Date', visible: true },
]
const demoRows = [
  { name: 'Sample A', category: 'Maintenance', date: '2027-01-01' },
  { name: 'Sample B', category: 'Engineering', date: '2027-01-02' },
]

const activeModule = computed(() => modules.value.find((item) => item.id === activeModuleId.value) ?? null)

function syncSelection(): void {
  for (const mod of modules.value) {
    for (const comp of mod.components) {
      selection[comp.id] = mod.selectedComponentIds.includes(comp.id)
    }
  }
}

async function load(): Promise<void> {
  try {
    modules.value = await pageConfigService.moduleList()
    syncSelection()
    if (!activeModuleId.value || !modules.value.some((item) => item.id === activeModuleId.value)) {
      activeModuleId.value = modules.value[0]?.id ?? null
    }
  } catch {
    ElMessage.error(t('plugin.pageSettings.loadFailed'))
  }
}

async function refreshMenus(): Promise<void> {
  await menuStore.load()
}

async function saveSubscription(mod: ModuleItem): Promise<void> {
  const componentIds = mod.components.filter((comp) => selection[comp.id]).map((comp) => comp.id)
  if (!componentIds.length) {
    ElMessage.warning(t('plugin.moduleHub.invalidSelection'))
    return
  }
  try {
    await pageConfigService.subscribe({ moduleId: mod.id, componentIds })
    await Promise.all([load(), refreshMenus()])
    ElMessage.success(t('plugin.moduleHub.subscribedDone'))
  } catch {
    ElMessage.error(t('plugin.moduleHub.saveFailed'))
  }
}

async function removeSubscription(mod: ModuleItem): Promise<void> {
  try {
    await pageConfigService.unsubscribe(mod.id)
    await Promise.all([load(), refreshMenus()])
    ElMessage.success(t('plugin.moduleHub.unsubscribedDone'))
  } catch {
    ElMessage.error(t('plugin.moduleHub.saveFailed'))
  }
}

function openModuleDialog(mod?: ModuleItem): void {
  editingModuleId.value = mod?.id ?? null
  Object.assign(moduleForm, {
    code: mod?.code ?? '', name: mod?.name ?? '', description: mod?.description ?? '',
    icon: mod?.icon ?? 'Package', category: mod?.category ?? '',
  })
  moduleDialog.value = true
}

async function submitModule(): Promise<void> {
  try {
    const payload = { ...moduleForm }
    const saved = editingModuleId.value
      ? await pageConfigService.moduleUpdate(editingModuleId.value, payload)
      : await pageConfigService.moduleCreate(payload)
    moduleDialog.value = false
    await load()
    activeModuleId.value = saved.id
    ElMessage.success(t('plugin.moduleHub.saved'))
  } catch {
    ElMessage.error(t('plugin.moduleHub.saveFailed'))
  }
}

async function publishModule(mod: ModuleItem): Promise<void> {
  try {
    await pageConfigService.modulePublish(mod.id)
    await Promise.all([load(), refreshMenus()])
    ElMessage.success(t('plugin.moduleHub.publishedDone'))
  } catch {
    ElMessage.error(t('plugin.moduleHub.saveFailed'))
  }
}

async function deleteModule(mod: ModuleItem): Promise<void> {
  try {
    await pageConfigService.moduleDelete(mod.id)
    await load()
    ElMessage.success(t('plugin.moduleHub.deleted'))
  } catch {
    ElMessage.error(t('plugin.moduleHub.saveFailed'))
  }
}

function openComponentDialog(comp?: ModuleComponentItem): void {
  editingComponentId.value = comp?.id ?? null
  Object.assign(componentForm, {
    code: comp?.code ?? '', name: comp?.name ?? '', pageCode: comp?.pageCode ?? '',
    icon: comp?.icon ?? 'Table', permission: comp?.permission ?? '',
    layoutJson: comp?.layoutJson ?? '{}', sort: comp?.sort ?? 0,
  })
  componentDialog.value = true
}

async function submitComponent(): Promise<void> {
  if (!activeModuleId.value) return
  try {
    const payload = { ...componentForm }
    if (editingComponentId.value) {
      await pageConfigService.componentUpdate(editingComponentId.value, payload)
    } else {
      await pageConfigService.componentCreate(activeModuleId.value, payload)
    }
    componentDialog.value = false
    await load()
    ElMessage.success(t('plugin.moduleHub.saved'))
  } catch {
    ElMessage.error(t('plugin.moduleHub.saveFailed'))
  }
}

async function deleteComponent(comp: ModuleComponentItem): Promise<void> {
  try {
    await pageConfigService.componentDelete(comp.id)
    await load()
    ElMessage.success(t('plugin.moduleHub.deleted'))
  } catch {
    ElMessage.error(t('plugin.moduleHub.saveFailed'))
  }
}

function applyRules(): void {
  const rules = rulesBuilderRef.value?.getRules()
  if (rules) {
    componentForm.layoutJson = JSON.stringify(
      { items: [{ key: 'table', rules }] },
      null,
      2,
    )
  }
  rulesDialog.value = false
}

onMounted(() => void load())
</script>

<style scoped>
.module-hub { display: flex; flex-direction: column; gap: 16px; }
.hub-tabs :deep(.el-tabs__content) { padding-top: 4px; }
.hub-hint { margin: 0 0 14px; font-size: 12px; color: var(--el-text-color-secondary); }
.hub-empty { padding: 28px 0; text-align: center; color: var(--el-text-color-secondary); font-size: 13px; }
.module-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 14px; }
.module-card { border: 1px solid var(--el-border-color-lighter); border-radius: 10px; padding: 16px; background: var(--el-bg-color); }
.module-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.module-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.module-name { font-size: 14px; font-weight: 500; }
.module-desc { margin-top: 6px; font-size: 12px; color: var(--el-text-color-secondary); }
.module-actions { display: flex; gap: 6px; flex-shrink: 0; }
.component-list { margin-top: 14px; border-top: 1px solid var(--el-border-color-lighter); padding-top: 10px; display: flex; flex-direction: column; gap: 8px; }
.component-option { display: flex; align-items: center; gap: 8px; font-size: 12px; cursor: pointer; }
.component-name { flex: 1; }
.component-option code { font-size: 11px; color: var(--el-text-color-secondary); }
.builder-layout { display: grid; grid-template-columns: 240px 1fr; gap: 16px; min-height: 360px; }
.builder-side { border-right: 1px solid var(--el-border-color-lighter); padding-right: 14px; }
.side-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; font-size: 13px; font-weight: 500; }
.side-list { display: flex; flex-direction: column; gap: 6px; }
.side-item { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; border: 1px solid transparent; border-radius: 8px; background: transparent; padding: 8px 10px; cursor: pointer; text-align: left; font-size: 13px; color: var(--el-text-color-primary); }
.side-item.active { border-color: var(--el-color-primary-light-5); background: var(--el-color-primary-light-9); }
.side-item code { font-size: 11px; color: var(--el-text-color-secondary); }
.builder-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.builder-title { font-size: 14px; font-weight: 500; }
.builder-title code { margin-left: 8px; font-size: 11px; color: var(--el-text-color-secondary); }
.builder-actions { display: flex; gap: 6px; }
.component-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; font-size: 13px; font-weight: 500; }
.layout-rules-field { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; width: 100%; }
.rules-input { width: 100%; }
.muted { color: var(--el-text-color-secondary); }
</style>
