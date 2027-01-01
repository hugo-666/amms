<template>
  <div class="role-page">
    <div class="table-card" :class="{ 'is-maximized': maximized }">
      <div class="table-head">
        <div class="table-heading">
          <h2 class="table-title">{{ t('role.title') }}</h2>
          <p class="table-subtitle">{{ t('role.subtitle') }}</p>
        </div>
        <div class="table-tools">
          <el-button
            v-permission="PERMISSIONS.systemRoleCreate"
            type="primary"
            :icon="Plus"
            @click="openCreate"
          >
            {{ t('role.add') }}
          </el-button>
          <el-button circle :title="t('role.refresh')" :icon="RefreshCw" @click="reload" />
          <el-button
            circle
            :title="maximized ? t('role.restore') : t('role.maximize')"
            :icon="maximized ? Minimize2 : Maximize2"
            @click="maximized = !maximized"
          />
          <el-popover placement="bottom-end" :width="170" trigger="click">
            <template #reference>
              <el-button circle :title="t('role.columnSettings')" :icon="Settings" />
            </template>
            <div class="column-options">
              <el-checkbox
                v-for="column in TOGGLE_COLUMNS"
                :key="column.key"
                v-model="columnVisibility[column.key]"
              >
                {{ t(column.label) }}
              </el-checkbox>
            </div>
          </el-popover>
        </div>
      </div>

      <el-table v-loading="roleStore.loading" :data="roleStore.roles" class="role-table" row-key="id">
        <el-table-column v-if="columnVisibility.code" :label="t('role.code')" min-width="200">
          <template #default="{ row }">
            <div class="role-code-cell">
              <span class="role-code">{{ row.code }}</span>
              <el-tag v-if="row.builtin" size="small" type="info">{{ t('role.builtin') }}</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column v-if="columnVisibility.name" prop="name" :label="t('role.name')" min-width="180" />
        <el-table-column v-if="columnVisibility.permissions" :label="t('role.permissions')" min-width="170">
          <template #default="{ row }">
            <el-tooltip
              v-if="row.permissionCodes.length"
              placement="top"
              :content="permTooltip(row)"
              :hide-after="0"
            >
              <span class="role-perm-summary">{{ permSummary(row) }}</span>
            </el-tooltip>
            <span v-else class="role-muted">{{ t('role.noPermissions') }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columnVisibility.users" :label="t('role.users')" width="120">
          <template #default="{ row }">{{ t('role.userCount', { count: row.userCount }) }}</template>
        </el-table-column>
        <el-table-column
          v-if="columnVisibility.actions"
          :label="t('role.actions')"
          width="150"
          fixed="right"
        >
          <template #default="{ row }">
            <div class="role-actions">
              <el-button
                v-permission="PERMISSIONS.systemRoleUpdate"
                link
                type="primary"
                :disabled="row.builtin"
                :title="row.builtin ? t('role.builtinHint') : undefined"
                @click="openEdit(row)"
              >
                {{ t('role.editAction') }}
              </el-button>
              <el-popconfirm
                :title="t('role.deleteConfirm', { role: row.name })"
                :confirm-button-text="t('role.deleteAction')"
                :cancel-button-text="t('role.cancel')"
                :disabled="row.builtin || row.userCount > 0"
                @confirm="onDelete(row)"
              >
                <template #reference>
                  <el-button
                    v-permission="PERMISSIONS.systemRoleDelete"
                    link
                    type="danger"
                    :disabled="row.builtin || row.userCount > 0"
                    :title="row.builtin ? t('role.builtinHint') : row.userCount > 0 ? t('role.inUseHint') : undefined"
                  >
                    {{ t('role.deleteAction') }}
                  </el-button>
                </template>
              </el-popconfirm>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-drawer
      v-model="drawerVisible"
      :title="editingId === null ? t('role.createTitle') : t('role.editTitle')"
      size="680px"
      :close-on-click-modal="false"
    >
      <el-form label-position="top" class="role-form" @submit.prevent>
        <div class="role-form-grid">
          <el-form-item :label="t('role.code')" required>
            <el-input
              v-model="form.code"
              :disabled="editingId !== null"
              :placeholder="t('role.codePlaceholder')"
              maxlength="32"
            />
            <div class="role-field-hint">{{ t('role.codeHint') }}</div>
          </el-form-item>
          <el-form-item :label="t('role.name')" required>
            <el-input v-model="form.name" :placeholder="t('role.namePlaceholder')" maxlength="64" />
          </el-form-item>
        </div>

        <el-form-item :label="t('role.permissions')">
          <div class="role-perm-picker">
            <div class="role-perm-toolbar">
              <el-input
                v-model="permFilter"
                size="small"
                clearable
                :prefix-icon="Search"
                :placeholder="t('role.permFilterPlaceholder')"
              />
              <span class="role-perm-count">
                {{ t('role.permissionSelected', { selected: form.permissionCodes.length, total: permissionTotal }) }}
              </span>
            </div>
            <div class="role-perm-toolbar role-perm-toolbar-sub">
              <el-button link type="primary" size="small" @click="selectAllFiltered">
                {{ t('role.permSelectAll') }}
              </el-button>
              <el-button link size="small" @click="clearPermissions">
                {{ t('role.permClear') }}
              </el-button>
              <el-button
                link
                size="small"
                :type="checkedOnly ? 'primary' : ''"
                @click="checkedOnly = !checkedOnly"
              >
                {{ t('role.permCheckedOnly') }}
              </el-button>
              <span class="role-perm-toolbar-spacer" />
              <el-button link size="small" @click="setAllExpanded(true)">
                {{ t('role.permExpandAll') }}
              </el-button>
              <el-button link size="small" @click="setAllExpanded(false)">
                {{ t('role.permCollapseAll') }}
              </el-button>
            </div>
            <div class="role-perm-tree-box">
              <el-tree
                ref="treeRef"
                :data="roleStore.permissionTree"
                node-key="id"
                show-checkbox
                check-strictly
                default-expand-all
                :expand-on-click-node="false"
                :filter-node-method="filterNode"
                @check="onCheck"
              >
                <template #default="{ data }">
                  <span class="perm-node" :class="`perm-node-${data.menuType.toLowerCase()}`">
                    <el-icon v-if="data.menuType !== 'F' && icons[data.icon as string]" class="perm-node-icon">
                      <component :is="icons[data.icon as string]" />
                    </el-icon>
                    <span class="perm-node-label">{{ nodeLabel(data) }}</span>
                    <el-tag
                      v-if="data.menuType === 'C' && data.permission"
                      size="small"
                      effect="plain"
                      type="info"
                      class="perm-access-tag"
                    >
                      {{ t('role.permMenuAccess') }}
                    </el-tag>
                    <span class="perm-node-code">{{ data.permission || data.code }}</span>
                  </span>
                </template>
              </el-tree>
            </div>
            <div class="role-field-hint role-perm-hint">{{ t('role.permTreeHint') }}</div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="drawerVisible = false">{{ t('role.cancel') }}</el-button>
        <el-button type="primary" :loading="roleStore.saving" @click="submit">
          {{ t('role.save') }}
        </el-button>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Maximize2, Minimize2, Plus, RefreshCw, Search, Settings } from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { icons } from '@/icons'
import { i18n } from '@/locales'
import { useRoleStore } from '@/stores/role'
import type { PermissionTreeNode, RoleItem } from '@/types/role'

const CODE_PATTERN = /^[a-z][a-z0-9_-]{1,31}$/

type ColumnKey = 'code' | 'name' | 'permissions' | 'users' | 'actions'

const TOGGLE_COLUMNS: Array<{ key: ColumnKey; label: string }> = [
  { key: 'code', label: 'role.code' },
  { key: 'name', label: 'role.name' },
  { key: 'permissions', label: 'role.permissions' },
  { key: 'users', label: 'role.users' },
  { key: 'actions', label: 'role.actions' },
]

/** Minimal structural typing for the el-tree instance we drive programmatically. */
interface TreeNodeApi {
  expanded: boolean
  childNodes: TreeNodeApi[]
}
interface TreeApi {
  filter(value: string): void
  setCheckedKeys(keys: Array<number | string>): void
  getCheckedKeys(): Array<number | string>
  getHalfCheckedKeys(): Array<number | string>
  store: { root: TreeNodeApi }
}

const { t } = useI18n()
const roleStore = useRoleStore()

const maximized = ref(false)
const columnVisibility = reactive<Record<ColumnKey, boolean>>({
  code: true,
  name: true,
  permissions: true,
  users: true,
  actions: true,
})

const drawerVisible = ref(false)
const editingId = ref<number | null>(null)
const permFilter = ref('')
const checkedOnly = ref(false)
const treeRef = ref<TreeApi | null>(null)
/** Guards against echo loops while the tree checked state is synced from codes. */
const syncing = ref(false)
const form = reactive<{ code: string; name: string; permissionCodes: string[] }>({
  code: '',
  name: '',
  permissionCodes: [],
})

const selectedCodeSet = computed(() => new Set(form.permissionCodes))

const permissionTotal = computed(() => {
  let count = 0
  const walk = (nodes: PermissionTreeNode[]): void => {
    for (const node of nodes) {
      if (node.permission) count += 1
      if (node.children?.length) walk(node.children)
    }
  }
  walk(roleStore.permissionTree)
  return count
})

/** Permission code -> top-level module label (its M directory in the resource tree). */
const moduleLabelByCode = computed<Map<string, string>>(() => {
  const map = new Map<string, string>()
  const collect = (nodes: PermissionTreeNode[], module: string | null): void => {
    for (const node of nodes) {
      const label = module ?? nodeLabel(node)
      if (node.permission) map.set(node.permission, label)
      if (node.children?.length) collect(node.children, label)
    }
  }
  collect(roleStore.permissionTree, null)
  return map
})

function moduleCounts(role: RoleItem): Array<{ label: string; count: number }> {
  const order: string[] = []
  const counts = new Map<string, number>()
  for (const code of role.permissionCodes) {
    const label = moduleLabelByCode.value.get(code) ?? code
    if (!counts.has(label)) order.push(label)
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return order.map((label) => ({ label, count: counts.get(label) ?? 0 }))
}

function permSummary(role: RoleItem): string {
  return t('role.permSummary', { count: role.permissionCodes.length, modules: moduleCounts(role).length })
}

function permTooltip(role: RoleItem): string {
  return moduleCounts(role)
    .map((m) => `${m.label} ${m.count}`)
    .join(' / ')
}

onMounted(() => {
  void reload()
})

async function reload(): Promise<void> {
  try {
    await roleStore.loadAll()
  } catch {
    ElMessage.error(t('role.loadFailed'))
  }
}

// ---------- tree node labels ----------

function actionLabel(node: PermissionTreeNode): string {
  const action = (node.permission ?? node.code).split(':').pop() ?? ''
  const key = `common.action.${action}`
  if (i18n.global.te(key)) return i18n.global.t(key) as string
  return node.name
}

function nodeLabel(node: PermissionTreeNode): string {
  if (node.menuType === 'F') return actionLabel(node)
  if (node.i18nKey && i18n.global.te(`menu.${node.i18nKey}`)) {
    return i18n.global.t(`menu.${node.i18nKey}`) as string
  }
  return node.name
}

// ---------- checked <-> codes mapping ----------
// The tree runs in check-strictly mode with manual linkage: checking a menu (C)
// grants its access right plus every button below it; checking a button (F)
// implies its menu access. This keeps "access without buttons" and
// "access with partial buttons" exactly representable, and the submitted
// permission-code set always mirrors what the tree shows.

function collectCodes(nodes: PermissionTreeNode[], keys: Set<number>, out: Set<string>): void {
  for (const node of nodes) {
    if (node.permission && keys.has(node.id)) out.add(node.permission)
    if (node.children?.length) collectCodes(node.children, keys, out)
  }
}

/** Parent (C host) of a node id, or null when the node is top-level / missing. */
function findParentNode(nodes: PermissionTreeNode[], id: number, parent: PermissionTreeNode | null): PermissionTreeNode | null {
  for (const node of nodes) {
    if (node.id === id) return parent
    if (node.children?.length) {
      const found = findParentNode(node.children, id, node)
      if (found) return found
    }
  }
  return null
}

function checkedKeysFromCodes(nodes: PermissionTreeNode[], codes: Set<string>, out: number[]): number[] {
  for (const node of nodes) {
    if (node.permission && codes.has(node.permission)) out.push(node.id)
    if (node.children?.length) checkedKeysFromCodes(node.children, codes, out)
  }
  return out
}

function syncTreeChecked(): void {
  syncing.value = true
  try {
    treeRef.value?.setCheckedKeys(checkedKeysFromCodes(roleStore.permissionTree, selectedCodeSet.value, []))
  } finally {
    void nextTick(() => {
      syncing.value = false
    })
  }
}

function onCheck(data: PermissionTreeNode): void {
  if (syncing.value) return
  const keys = new Set<number>((treeRef.value?.getCheckedKeys() ?? []).map(Number))
  if (data.menuType === 'C') {
    // Menu toggle drives its buttons; the access right rides on the menu node itself.
    const on = keys.has(data.id)
    for (const child of data.children ?? []) {
      if (!child.permission) continue
      if (on) keys.add(child.id)
      else keys.delete(child.id)
    }
  } else if (data.menuType === 'F' && keys.has(data.id)) {
    // Checking a button implies its menu access right.
    const parent = findParentNode(roleStore.permissionTree, data.id, null)
    if (parent?.permission) keys.add(parent.id)
  }
  syncing.value = true
  try {
    treeRef.value?.setCheckedKeys([...keys])
  } finally {
    void nextTick(() => {
      syncing.value = false
    })
  }
  const codes = new Set<string>()
  collectCodes(roleStore.permissionTree, keys, codes)
  form.permissionCodes = [...codes]
}

// ---------- filter / bulk operations ----------

function matchesKeyword(node: PermissionTreeNode, keyword: string): boolean {
  if (!keyword) return true
  return (
    node.code.toLowerCase().includes(keyword) ||
    node.name.toLowerCase().includes(keyword) ||
    nodeLabel(node).toLowerCase().includes(keyword)
  )
}

function filterNode(value: string, data: PermissionTreeNode): boolean {
  if (checkedOnly.value && (!data.permission || !selectedCodeSet.value.has(data.permission))) {
    return false
  }
  return matchesKeyword(data, value.trim().toLowerCase())
}

function walkExpanded(node: TreeNodeApi, expanded: boolean): void {
  node.expanded = expanded
  for (const child of node.childNodes ?? []) walkExpanded(child, expanded)
}

function setAllExpanded(expanded: boolean): void {
  const root = treeRef.value?.store?.root
  if (root) for (const child of root.childNodes ?? []) walkExpanded(child, expanded)
}

function selectAllFiltered(): void {
  const keyword = permFilter.value.trim().toLowerCase()
  const codes = new Set(form.permissionCodes)
  const walk = (nodes: PermissionTreeNode[]): void => {
    for (const node of nodes) {
      if (node.permission && matchesKeyword(node, keyword)) codes.add(node.permission)
      if (node.children?.length) walk(node.children)
    }
  }
  walk(roleStore.permissionTree)
  form.permissionCodes = [...codes]
  syncTreeChecked()
}

function clearPermissions(): void {
  form.permissionCodes = []
  syncTreeChecked()
}

watch(permFilter, (value) => {
  if (value.trim()) setAllExpanded(true)
  treeRef.value?.filter(value)
})
watch(checkedOnly, () => {
  treeRef.value?.filter(permFilter.value)
})

// ---------- drawer lifecycle ----------

function afterDrawerOpen(): void {
  void nextTick(() => {
    setAllExpanded(true)
    syncTreeChecked()
  })
}

const openCreate = () => {
  if (!roleStore.canCreate) return
  editingId.value = null
  permFilter.value = ''
  checkedOnly.value = false
  form.code = ''
  form.name = ''
  form.permissionCodes = []
  drawerVisible.value = true
  afterDrawerOpen()
}

const openEdit = (role: RoleItem) => {
  if (role.builtin || !roleStore.canUpdate) return
  editingId.value = role.id
  permFilter.value = ''
  checkedOnly.value = false
  form.code = role.code
  form.name = role.name
  form.permissionCodes = [...role.permissionCodes]
  drawerVisible.value = true
  afterDrawerOpen()
}

const submit = async () => {
  const code = form.code.trim()
  const name = form.name.trim()
  if (!name || (editingId.value === null && !CODE_PATTERN.test(code))) {
    ElMessage.warning(t('role.required'))
    return
  }
  try {
    if (editingId.value === null) {
      await roleStore.createRole({ code, name, permissionCodes: [...form.permissionCodes] })
      ElMessage.success(t('role.createSuccess'))
    } else {
      await roleStore.updateRole(editingId.value, {
        name,
        permissionCodes: [...form.permissionCodes],
      })
      ElMessage.success(t('role.updateSuccess'))
    }
    drawerVisible.value = false
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('role.saveFailed'))
  }
}

const onDelete = async (role: RoleItem) => {
  if (role.builtin || role.userCount > 0 || !roleStore.canDelete) return
  try {
    await roleStore.removeRole(role.id)
    ElMessage.success(t('role.deleteSuccess'))
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('role.deleteFailed'))
  }
}
</script>

<style scoped lang="scss">
.role-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 100%;
}

.table-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 14px 16px 12px;
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius);

  &.is-maximized {
    position: fixed;
    inset: 12px;
    z-index: 2200;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25);
  }
}

.table-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.table-heading {
  min-width: 0;
}

.table-title {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--amms-text-main);
}

.table-subtitle {
  margin-top: 4px;
  font-size: 13px;
  color: var(--amms-text-secondary);
}

.table-tools {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;

  .el-button + .el-button {
    margin-left: 0;
  }
}

.role-table {
  flex: 1;
  width: 100%;
  --el-table-bg-color: var(--amms-pref-panel);
  --el-table-tr-bg-color: var(--amms-pref-panel);
  --el-table-header-bg-color: var(--amms-inset);
  --el-table-header-text-color: var(--amms-text-main);
  --el-table-row-hover-bg-color: var(--amms-inset);
  --el-table-border-color: var(--amms-border);

  :deep(.el-table__empty-block) {
    min-height: 320px;
  }

  :deep(th.el-table__cell) {
    font-weight: 600;
  }
}

.role-code-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.role-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  color: var(--amms-text-main);
}

.role-perm-summary {
  font-size: 13px;
  color: var(--amms-text-main);
  cursor: default;
}

.role-muted {
  font-size: 12px;
  color: var(--amms-text-muted);
}

.role-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.column-options {
  display: flex;
  flex-direction: column;
  gap: 2px;

  :deep(.el-checkbox) {
    height: 28px;
    margin-right: 0;
  }
}

// ---------- drawer form ----------

.role-form {
  padding: 0 4px;
}

.role-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}

.role-field-hint {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--amms-text-secondary);
}

// ---------- permission tree picker ----------

.role-perm-picker {
  width: 100%;
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius-sm);
  background: var(--amms-inset);
}

.role-perm-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--amms-border);

  .el-input {
    flex: 1;
    min-width: 0;
  }

  .el-button + .el-button {
    margin-left: 0;
  }

  &.role-perm-toolbar-sub {
    padding: 5px 10px;
    background: var(--amms-pref-panel);
  }
}

.role-perm-toolbar-spacer {
  flex: 1;
}

.role-perm-count {
  flex: 0 0 auto;
  font-size: 12px;
  color: var(--amms-text-secondary);
  white-space: nowrap;
}

.role-perm-tree-box {
  max-height: 420px;
  overflow-y: auto;
  padding: 6px 8px;
  background: var(--amms-pref-panel);

  :deep(.el-tree) {
    background: transparent;
    --el-tree-node-content-height: 30px;
    --el-tree-node-hover-bg-color: var(--amms-inset);
  }

  :deep(.el-tree-node__content) {
    border-radius: 6px;
  }
}

.perm-node {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
  padding-right: 8px;
}

.perm-node-icon {
  flex-shrink: 0;
  font-size: 14px;
  color: var(--amms-text-secondary);
}

.perm-node-label {
  font-size: 13px;
  color: var(--amms-text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.perm-node-m .perm-node-label {
  font-weight: 600;
}

.perm-access-tag {
  flex-shrink: 0;
  margin: 0;
}

.perm-node-code {
  margin-left: auto;
  flex: 0 1 auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  color: var(--amms-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.role-perm-hint {
  padding: 6px 10px 8px;
  border-top: 1px dashed var(--amms-border);
  margin-top: 0;
}
</style>
