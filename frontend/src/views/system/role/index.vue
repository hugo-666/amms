<template>
  <div class="role-page">
    <div class="role-header">
      <div class="role-heading">
        <h2 class="role-title">{{ t('role.title') }}</h2>
        <p class="role-subtitle">{{ t('role.subtitle') }}</p>
      </div>
      <el-button
        v-permission="PERMISSIONS.systemRoleCreate"
        type="primary"
        :icon="Plus"
        @click="openCreate"
      >
        {{ t('role.add') }}
      </el-button>
    </div>

    <el-table :data="roleStore.roles" class="role-table" row-key="id">
      <el-table-column :label="t('role.code')" min-width="180">
        <template #default="{ row }">
          <div class="role-code-cell">
            <span class="role-code">{{ row.code }}</span>
            <el-tag v-if="row.builtin" size="small" type="info">{{ t('role.builtin') }}</el-tag>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="name" :label="t('role.name')" min-width="180" />
      <el-table-column :label="t('role.permissions')" min-width="280">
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
      <el-table-column :label="t('role.users')" width="120">
        <template #default="{ row }">{{ t('role.userCount', { count: row.userCount }) }}</template>
      </el-table-column>
      <el-table-column :label="t('role.actions')" width="170" fixed="right">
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

    <el-dialog
      v-model="dialogVisible"
      :title="editingId === null ? t('role.createTitle') : t('role.editTitle')"
      width="560px"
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
            <el-checkbox-group v-model="form.permissionCodes">
              <el-checkbox
                v-for="perm in roleStore.permissions"
                :key="perm.code"
                :value="perm.code"
              >
                {{ perm.code }}
              </el-checkbox>
            </el-checkbox-group>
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
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Plus } from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { useRoleStore } from '@/stores/role'
import type { RoleItem } from '@/types/role'

const CODE_PATTERN = /^[a-z][a-z0-9_-]{1,31}$/

const { t } = useI18n()
const roleStore = useRoleStore()

const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const form = reactive<{ code: string; name: string; permissionCodes: string[] }>({
  code: '',
  name: '',
  permissionCodes: [],
})

onMounted(() => {
  void roleStore.loadAll().catch(() => ElMessage.error(t('role.loadFailed')))
})

const openCreate = () => {
  if (!roleStore.canCreate) return
  editingId.value = null
  form.code = ''
  form.name = ''
  form.permissionCodes = []
  dialogVisible.value = true
}

const openEdit = (role: RoleItem) => {
  if (role.builtin || !roleStore.canUpdate) return
  editingId.value = role.id
  form.code = role.code
  form.name = role.name
  form.permissionCodes = [...role.permissionCodes]
  dialogVisible.value = true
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
  min-height: 100%;
  padding: 20px;
  background: var(--amms-pref-panel);
  border-radius: var(--amms-radius);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.role-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.role-heading {
  min-width: 0;
}

.role-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--amms-text-main);
}

.role-subtitle {
  margin-top: 4px;
  font-size: 13px;
  color: var(--amms-text-secondary);
}

.role-table {
  width: 100%;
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

.role-field-hint {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--amms-text-secondary);
}

.role-perm-picker {
  width: 100%;
  max-height: 260px;
  overflow-y: auto;
  padding: 8px 12px;
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius-sm);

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
</style>
