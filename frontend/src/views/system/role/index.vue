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
        <el-table-column v-if="columnVisibility.permissions" :label="t('role.permissions')" min-width="300">
          <template #default="{ row }">
            <div v-if="row.permissionCodes.length" class="role-perm-cell">
              <el-tag
                v-for="code in row.permissionCodes.slice(0, 4)"
                :key="code"
                size="small"
                class="role-perm-tag"
              >
                {{ code }}
              </el-tag>
              <span v-if="row.permissionCodes.length > 4" class="role-perm-more">
                +{{ row.permissionCodes.length - 4 }}
              </span>
            </div>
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

    <el-dialog
      v-model="dialogVisible"
      :title="editingId === null ? t('role.createTitle') : t('role.editTitle')"
      width="600px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-position="top" @submit.prevent>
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
          <el-input
            v-model="form.name"
            :placeholder="t('role.namePlaceholder')"
            maxlength="64"
          />
        </el-form-item>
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
                {{ t('role.permissionSelected', { selected: form.permissionCodes.length, total: roleStore.permissions.length }) }}
              </span>
              <el-button link type="primary" size="small" @click="selectFiltered">
                {{ t('role.permSelectAll') }}
              </el-button>
              <el-button link size="small" @click="clearPermissions">
                {{ t('role.permClear') }}
              </el-button>
            </div>
            <div class="role-perm-list">
              <el-checkbox-group v-model="form.permissionCodes">
                <el-checkbox
                  v-for="perm in filteredPermissions"
                  :key="perm.code"
                  :value="perm.code"
                >
                  <span class="role-perm-code">{{ perm.code }}</span>
                  <span class="role-perm-name">{{ perm.name }}</span>
                </el-checkbox>
              </el-checkbox-group>
              <div v-if="!filteredPermissions.length" class="role-perm-empty">
                {{ t('role.permNoMatch') }}
              </div>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('role.cancel') }}</el-button>
        <el-button type="primary" :loading="roleStore.saving" @click="submit">
          {{ t('role.save') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Maximize2, Minimize2, Plus, RefreshCw, Search, Settings } from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { useRoleStore } from '@/stores/role'
import type { RoleItem } from '@/types/role'

const CODE_PATTERN = /^[a-z][a-z0-9_-]{1,31}$/

type ColumnKey = 'code' | 'name' | 'permissions' | 'users' | 'actions'

const TOGGLE_COLUMNS: Array<{ key: ColumnKey; label: string }> = [
  { key: 'code', label: 'role.code' },
  { key: 'name', label: 'role.name' },
  { key: 'permissions', label: 'role.permissions' },
  { key: 'users', label: 'role.users' },
  { key: 'actions', label: 'role.actions' },
]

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

const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const permFilter = ref('')
const form = reactive<{ code: string; name: string; permissionCodes: string[] }>({
  code: '',
  name: '',
  permissionCodes: [],
})

const filteredPermissions = computed(() => {
  const keyword = permFilter.value.trim().toLowerCase()
  if (!keyword) return roleStore.permissions
  return roleStore.permissions.filter(
    (perm) => perm.code.toLowerCase().includes(keyword) || perm.name.toLowerCase().includes(keyword),
  )
})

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

const openCreate = () => {
  if (!roleStore.canCreate) return
  editingId.value = null
  permFilter.value = ''
  form.code = ''
  form.name = ''
  form.permissionCodes = []
  dialogVisible.value = true
}

const openEdit = (role: RoleItem) => {
  if (role.builtin || !roleStore.canUpdate) return
  editingId.value = role.id
  permFilter.value = ''
  form.code = role.code
  form.name = role.name
  form.permissionCodes = [...role.permissionCodes]
  dialogVisible.value = true
}

function selectFiltered(): void {
  const merged = new Set([...form.permissionCodes, ...filteredPermissions.value.map((perm) => perm.code)])
  form.permissionCodes = [...merged]
}

function clearPermissions(): void {
  form.permissionCodes = []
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
    dialogVisible.value = false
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

.role-perm-cell {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.role-perm-tag {
  margin: 0;
}

.role-perm-more {
  font-size: 12px;
  color: var(--amms-text-secondary);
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

.role-field-hint {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--amms-text-secondary);
}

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
}

.role-perm-count {
  flex: 0 0 auto;
  font-size: 12px;
  color: var(--amms-text-secondary);
  white-space: nowrap;
}

.role-perm-list {
  max-height: 260px;
  overflow-y: auto;
  padding: 6px 10px;
  background: var(--amms-pref-panel);

  :deep(.el-checkbox-group) {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  :deep(.el-checkbox) {
    margin-right: 0;
    height: 30px;
  }
}

.role-perm-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  color: var(--amms-text-main);
}

.role-perm-name {
  margin-left: 8px;
  font-size: 12px;
  color: var(--amms-text-muted);
}

.role-perm-empty {
  padding: 18px 0;
  text-align: center;
  font-size: 12px;
  color: var(--amms-text-muted);
}
</style>
