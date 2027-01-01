<template>
  <div class="permission-page">
    <div class="search-card">
      <div class="search-grid">
        <div class="search-item">
          <span class="search-label">{{ t('permission.code') }}</span>
          <el-input
            v-model="filters.code"
            :placeholder="t('permission.codePlaceholder')"
            clearable
            @keyup.enter="applySearch"
          />
        </div>
        <div class="search-item">
          <span class="search-label">{{ t('permission.name') }}</span>
          <el-input
            v-model="filters.name"
            :placeholder="t('permission.namePlaceholder')"
            clearable
            @keyup.enter="applySearch"
          />
        </div>
        <div class="search-item">
          <span class="search-label">{{ t('permission.module') }}</span>
          <el-select v-model="filters.module" :placeholder="t('permission.modulePlaceholder')" clearable>
            <el-option
              v-for="option in MODULE_OPTIONS"
              :key="option.value"
              :label="t(option.label)"
              :value="option.value"
            />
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
          <el-popover placement="bottom-end" :width="170" trigger="click">
            <template #reference>
              <el-button circle :title="t('permission.columnSettings')" :icon="Settings" />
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

      <el-table
        v-loading="loading"
        :data="filteredPermissions"
        class="permission-table"
        :height="maximized ? 'calc(100vh - 246px)' : undefined"
      >
        <el-table-column
          v-if="columnVisibility.permissionId"
          prop="id"
          :label="t('permission.permissionId')"
          width="90"
          align="center"
        />
        <el-table-column v-if="columnVisibility.code" :label="t('permission.code')" min-width="250">
          <template #default="{ row }">
            <span class="code-cell">
              <code class="perm-code">{{ row.code }}</code>
              <el-button link type="primary" class="copy-btn" :title="t('permission.copy')" @click="copyCode(row.code)">
                <Copy :size="14" />
              </el-button>
            </span>
          </template>
        </el-table-column>
        <el-table-column
          v-if="columnVisibility.name"
          prop="name"
          :label="t('permission.name')"
          min-width="200"
          show-overflow-tooltip
        />
        <el-table-column v-if="columnVisibility.module" :label="t('permission.module')" width="130" align="center">
          <template #default="{ row }">{{ moduleLabel(row.code) }}</template>
        </el-table-column>
        <el-table-column v-if="columnVisibility.roles" :label="t('permission.roles')" min-width="260">
          <template #default="{ row }">
            <div v-if="rolesFor(row.code).length" class="role-tags">
              <el-tag
                v-for="role in rolesFor(row.code)"
                :key="role.id"
                size="small"
                effect="plain"
                :type="role.builtin ? 'warning' : 'primary'"
              >
                {{ role.name }}
              </el-tag>
            </div>
            <span v-else class="roles-none">{{ t('permission.rolesNone') }}</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="table-foot">
        <span class="foot-total">{{ t('permission.total', { total: filteredPermissions.length }) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Copy, Maximize2, Minimize2, RefreshCw, Settings } from 'lucide-vue-next'
import { permissionAdminService } from '@/services/permission-admin'
import type { PermissionItem, RoleItem } from '@/types/role'

type ColumnKey = 'permissionId' | 'code' | 'name' | 'module' | 'roles'

const TOGGLE_COLUMNS: Array<{ key: ColumnKey; label: string }> = [
  { key: 'permissionId', label: 'permission.permissionId' },
  { key: 'code', label: 'permission.code' },
  { key: 'name', label: 'permission.name' },
  { key: 'module', label: 'permission.module' },
  { key: 'roles', label: 'permission.roles' },
]
const MODULE_OPTIONS = [
  { value: 'system', label: 'permission.moduleSystem' },
  { value: 'market', label: 'permission.moduleMarket' },
  { value: 'maintenance', label: 'permission.moduleMaintenance' },
  { value: 'mro', label: 'permission.moduleMro' },
  { value: 'widget', label: 'permission.moduleWidget' },
  { value: 'other', label: 'permission.moduleOther' },
] as const
const MODULE_LABEL_KEYS: Record<string, string> = {
  system: 'permission.moduleSystem',
  market: 'permission.moduleMarket',
  maintenance: 'permission.moduleMaintenance',
  mro: 'permission.moduleMro',
  widget: 'permission.moduleWidget',
}

const { t } = useI18n()

const permissions = ref<PermissionItem[]>([])
const roles = ref<RoleItem[]>([])
const loading = ref(false)
const maximized = ref(false)

const filters = reactive({ code: '', name: '', module: '' })
const applied = reactive({ code: '', name: '', module: '' })

const columnVisibility = reactive<Record<ColumnKey, boolean>>({
  permissionId: true,
  code: true,
  name: true,
  module: true,
  roles: true,
})

const prefixOf = (code: string): string => code.split(':')[0] ?? ''

const moduleKeyOf = (code: string): string => {
  const prefix = prefixOf(code)
  return prefix in MODULE_LABEL_KEYS ? prefix : 'other'
}

const moduleLabel = (code: string): string => t(MODULE_LABEL_KEYS[prefixOf(code)] ?? 'permission.moduleOther')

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

const filteredPermissions = computed<PermissionItem[]>(() => {
  const code = applied.code.trim().toLowerCase()
  const name = applied.name.trim().toLowerCase()
  return permissions.value
    .filter((item) => {
      if (code && !item.code.toLowerCase().includes(code)) return false
      if (name && !item.name.toLowerCase().includes(name)) return false
      if (applied.module && moduleKeyOf(item.code) !== applied.module) return false
      return true
    })
    .sort((a, b) => a.id - b.id)
})

const applySearch = (): void => {
  applied.code = filters.code
  applied.name = filters.name
  applied.module = filters.module
}

const resetSearch = (): void => {
  filters.code = ''
  filters.name = ''
  filters.module = ''
  applied.code = ''
  applied.name = ''
  applied.module = ''
}

async function loadData(): Promise<void> {
  loading.value = true
  const [permissionResult, roleResult] = await Promise.allSettled([
    permissionAdminService.listPermissions(),
    permissionAdminService.listRoles(),
  ])
  if (permissionResult.status === 'fulfilled') {
    permissions.value = permissionResult.value
  } else {
    const reason = permissionResult.reason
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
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

.role-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.roles-none {
  font-size: 12.5px;
  color: var(--amms-text-muted);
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
