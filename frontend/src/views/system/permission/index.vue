<template>
  <div class="permission-page">
    <div class="search-card">
      <div class="search-grid">
        <div class="search-item">
          <span class="search-label">{{ t('permission.keyword') }}</span>
          <el-input
            v-model="filters.keyword"
            :placeholder="t('permission.keywordPlaceholder')"
            clearable
            @keyup.enter="applySearch"
          />
        </div>
        <div class="search-item">
          <span class="search-label">{{ t('permission.type') }}</span>
          <el-select v-model="filters.type" :placeholder="t('permission.typeAll')" clearable>
            <el-option :label="t('permission.typeDirectory')" value="M" />
            <el-option :label="t('permission.typeMenu')" value="C" />
            <el-option :label="t('permission.typeButton')" value="F" />
          </el-select>
        </div>
        <div class="search-actions">
          <el-button @click="resetSearch">{{ t('permission.reset') }}</el-button>
          <el-button type="primary" @click="applySearch">{{ t('permission.search') }}</el-button>
        </div>
      </div>
    </div>

    <div class="table-card" :class="{ 'is-maximized': maximized }">
      <div class="table-head">
        <h2 class="table-title">{{ t('permission.listTitle') }}</h2>
        <div class="table-tools">
          <el-button circle :title="t('permission.refresh')" :icon="RefreshCw" @click="loadData" />
          <el-button
            circle
            :title="maximized ? t('permission.restore') : t('permission.maximize')"
            :icon="maximized ? Minimize2 : Maximize2"
            @click="maximized = !maximized"
          />
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="filteredTree"
        class="permission-table"
        row-key="id"
        default-expand-all
        :tree-props="{ children: 'children' }"
        :height="maximized ? 'calc(100vh - 246px)' : undefined"
      >
        <el-table-column :label="t('permission.name')" min-width="300">
          <template #default="{ row }">
            <span class="node-cell">
              <span class="node-label">{{ nodeLabel(row) }}</span>
              <el-tag size="small" :type="TYPE_TAG[row.menuType]" class="node-type-tag">
                {{ t(TYPE_LABEL[row.menuType]) }}
              </el-tag>
            </span>
          </template>
        </el-table-column>
        <el-table-column :label="t('permission.code')" min-width="240">
          <template #default="{ row }">
            <span v-if="row.permission" class="code-cell">
              <code class="perm-code">{{ row.permission }}</code>
              <el-button
                link
                type="primary"
                class="copy-btn"
                :title="t('permission.copy')"
                @click="copyCode(row.permission)"
              >
                <Copy :size="14" />
              </el-button>
            </span>
            <span v-else class="code-none">—</span>
          </template>
        </el-table-column>
        <el-table-column :label="t('permission.roles')" min-width="260">
          <template #default="{ row }">
            <div v-if="row.permission && rolesFor(row.permission).length" class="role-tags">
              <el-tag
                v-for="role in rolesFor(row.permission)"
                :key="role.id"
                size="small"
                effect="plain"
                :type="role.builtin ? 'warning' : 'primary'"
              >
                {{ role.name }}
              </el-tag>
            </div>
            <span v-else-if="row.permission" class="roles-none">{{ t('permission.rolesNone') }}</span>
            <span v-else class="code-none">—</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="table-foot">
        <span class="foot-total">{{ t('permission.permTotal', { total: filteredCodeCount }) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Copy, Maximize2, Minimize2, RefreshCw } from 'lucide-vue-next'
import { permissionAdminService } from '@/services/permission-admin'
import type { PermissionTreeNode, RoleItem } from '@/types/role'

const TYPE_LABEL: Record<PermissionTreeNode['menuType'], string> = {
  M: 'permission.typeDirectory',
  C: 'permission.typeMenu',
  F: 'permission.typeButton',
}
const TYPE_TAG: Record<PermissionTreeNode['menuType'], 'info' | 'success' | 'warning'> = {
  M: 'info',
  C: 'success',
  F: 'warning',
}

const { t, te } = useI18n()

const tree = ref<PermissionTreeNode[]>([])
const roles = ref<RoleItem[]>([])
const loading = ref(false)
const maximized = ref(false)

const filters = reactive({ keyword: '', type: '' })
const applied = reactive({ keyword: '', type: '' })

const roleUsage = computed<Map<string, RoleItem[]>>(() => {
  const map = new Map<string, RoleItem[]>()
  for (const role of roles.value) {
    for (const code of role.permissionCodes) {
      map.set(code, [...(map.get(code) ?? []), role])
    }
  }
  return map
})

const rolesFor = (code: string): RoleItem[] => roleUsage.value.get(code) ?? []

function actionLabel(node: PermissionTreeNode): string {
  const action = (node.permission ?? node.code).split(':').pop() ?? ''
  const key = `common.action.${action}`
  if (te(key)) return t(key) as string
  return node.name
}

function nodeLabel(node: PermissionTreeNode): string {
  if (node.menuType === 'F') return actionLabel(node)
  if (node.i18nKey && te(`menu.${node.i18nKey}`)) return t(`menu.${node.i18nKey}`) as string
  return node.name
}

function matches(node: PermissionTreeNode, keyword: string, type: string): boolean {
  if (type && node.menuType !== type) return false
  if (!keyword) return true
  return (
    node.code.toLowerCase().includes(keyword) ||
    (node.permission ?? '').toLowerCase().includes(keyword) ||
    node.name.toLowerCase().includes(keyword) ||
    nodeLabel(node).toLowerCase().includes(keyword)
  )
}

/**
 * Filtered copy of the resource tree. A node matching both keyword and type
 * keeps its whole subtree; otherwise only matching descendants are kept so
 * matched leaf nodes stay visible under their ancestors.
 */
function filterTree(nodes: PermissionTreeNode[], keyword: string, type: string): PermissionTreeNode[] {
  const out: PermissionTreeNode[] = []
  for (const node of nodes) {
    const selfMatch = matches(node, keyword, type)
    const children = node.children?.length ? filterTree(node.children, keyword, type) : []
    if (selfMatch) out.push({ ...node, children: node.children?.length ? node.children : undefined })
    else if (children.length) out.push({ ...node, children })
  }
  return out
}

const filteredTree = computed<PermissionTreeNode[]>(() => {
  const keyword = applied.keyword.trim().toLowerCase()
  const type = applied.type
  if (!keyword && !type) return tree.value
  return filterTree(tree.value, keyword, type)
})

const filteredCodeCount = computed<number>(() => {
  let count = 0
  const walk = (nodes: PermissionTreeNode[]): void => {
    for (const node of nodes) {
      if (node.permission) count += 1
      if (node.children?.length) walk(node.children)
    }
  }
  walk(filteredTree.value)
  return count
})

const applySearch = (): void => {
  applied.keyword = filters.keyword
  applied.type = filters.type
}

const resetSearch = (): void => {
  filters.keyword = ''
  filters.type = ''
  applied.keyword = ''
  applied.type = ''
}

async function loadData(): Promise<void> {
  loading.value = true
  const [treeResult, roleResult] = await Promise.allSettled([
    permissionAdminService.permissionTree(),
    permissionAdminService.listRoles(),
  ])
  if (treeResult.status === 'fulfilled') {
    tree.value = treeResult.value
  } else {
    const reason = treeResult.reason
    ElMessage.error(reason instanceof Error ? reason.message : t('permission.loadFailed'))
  }
  // Role list is optional usage info: sessions without system:role:list just see no role tags.
  roles.value = roleResult.status === 'fulfilled' ? roleResult.value : []
  loading.value = false
}

function copyWithTextarea(text: string): void {
  const el = document.createElement('textarea')
  el.value = text
  el.setAttribute('readonly', '')
  el.style.position = 'fixed'
  el.style.opacity = '0'
  document.body.appendChild(el)
  el.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(el)
  if (!ok) throw new Error('copy failed')
}

async function copyCode(code: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(code)
    } else {
      copyWithTextarea(code)
    }
    ElMessage.success(t('permission.copied'))
  } catch {
    try {
      copyWithTextarea(code)
      ElMessage.success(t('permission.copied'))
    } catch {
      ElMessage.warning(code)
    }
  }
}

onMounted(() => {
  void loadData()
})
</script>

<style scoped lang="scss">
.permission-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 100%;
}

.search-card,
.table-card {
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius);
}

.search-card {
  padding: 16px 16px 12px;
}

.search-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 24px;
  align-items: center;
}

.search-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  :deep(.el-input),
  :deep(.el-select) {
    flex: 1;
    min-width: 0;
  }

  :deep(.el-select) {
    width: 100%;
  }
}

.search-label {
  flex: 0 0 auto;
  min-width: 64px;
  font-size: 13px;
  color: var(--amms-text-main);
  white-space: nowrap;
}

.search-actions {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;

  .el-button + .el-button {
    margin-left: 0;
  }
}

.table-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 14px 16px 12px;

  &.is-maximized {
    position: fixed;
    inset: 12px;
    z-index: 2200;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25);
  }
}

.table-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.table-title {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--amms-text-main);
}

.table-tools {
  display: flex;
  align-items: center;
  gap: 8px;

  .el-button + .el-button {
    margin-left: 0;
  }
}

.permission-table {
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

.node-cell {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.node-label {
  color: var(--amms-text-main);
}

.node-type-tag {
  flex: 0 0 auto;
}

.code-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.perm-code {
  padding: 1px 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  color: var(--amms-text-main);
  background: var(--amms-inset);
  border-radius: 4px;
}

.copy-btn {
  padding: 0;
  height: auto;
}

.code-none {
  color: var(--amms-text-muted);
}

.role-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.roles-none {
  font-size: 12.5px;
  color: var(--amms-text-muted);
}

.table-foot {
  display: flex;
  align-items: center;
  padding-top: 12px;
}

.foot-total {
  font-size: 13px;
  color: var(--amms-text-secondary);
}
</style>
