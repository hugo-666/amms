<template>
  <div class="department-page">
    <div class="table-card" :class="{ 'is-maximized': maximized }">
      <div class="table-head">
        <h2 class="table-title">{{ t('department.listTitle') }}</h2>
        <div class="table-tools">
          <el-button
            v-permission="PERMISSIONS.systemDepartmentCreate"
            type="primary"
            :icon="Plus"
            @click="openCreate()"
          >
            {{ t('department.add') }}
          </el-button>
          <el-button circle :title="t('department.refresh')" :icon="RefreshCw" @click="loadDepartments" />
          <el-button
            circle
            :title="maximized ? t('department.restore') : t('department.maximize')"
            :icon="maximized ? Minimize2 : Maximize2"
            @click="maximized = !maximized"
          />
          <el-popover placement="bottom-end" :width="170" trigger="click">
            <template #reference>
              <el-button circle :title="t('department.columnSettings')" :icon="Settings" />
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
        ref="tableRef"
        v-loading="loading"
        :data="rows"
        class="department-table"
        row-key="id"
        default-expand-all
        :tree-props="{ children: 'children' }"
        :height="maximized ? 'calc(100vh - 132px)' : undefined"
      >
        <el-table-column
          v-if="columnVisibility.name"
          prop="name"
          :label="t('department.name')"
          min-width="260"
        />
        <el-table-column
          v-if="columnVisibility.status"
          :label="t('department.status')"
          width="120"
          align="center"
        >
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small" effect="light">
              {{ row.status === 1 ? t('department.statusEnabled') : t('department.statusDisabled') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          v-if="columnVisibility.createdAt"
          :label="t('department.createdAt')"
          width="190"
          align="center"
        >
          <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column
          v-if="columnVisibility.remark"
          :label="t('department.remark')"
          min-width="260"
          align="center"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.remark || '—' }}</template>
        </el-table-column>
        <el-table-column :label="t('department.actions')" width="240" align="center" fixed="right">
          <template #default="{ row }">
            <el-button
              v-permission="PERMISSIONS.systemDepartmentCreate"
              link
              type="primary"
              @click="openCreate(row)"
            >
              {{ t('department.addChild') }}
            </el-button>
            <el-button
              v-permission="PERMISSIONS.systemDepartmentUpdate"
              link
              type="primary"
              @click="openEdit(row)"
            >
              {{ t('department.edit') }}
            </el-button>
            <el-popconfirm
              :title="t('department.deleteConfirm', { name: row.name })"
              :confirm-button-text="t('department.delete')"
              :cancel-button-text="t('department.cancel')"
              :disabled="hasChildren(row)"
              @confirm="onDelete(row)"
            >
              <template #reference>
                <el-button
                  v-permission="PERMISSIONS.systemDepartmentDelete"
                  link
                  type="danger"
                  :disabled="hasChildren(row)"
                  :title="hasChildren(row) ? t('department.hasChildrenHint') : undefined"
                >
                  {{ t('department.delete') }}
                </el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="editingId === null ? t('department.createTitle') : t('department.editTitle')"
      width="520px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-position="top" @submit.prevent>
        <el-form-item :label="t('department.parent')">
          <el-tree-select
            v-model="dialogForm.parentId"
            class="dialog-full"
            :data="parentOptions"
            :props="treeProps"
            node-key="id"
            check-strictly
            clearable
            default-expand-all
            :render-after-expand="false"
            :placeholder="t('department.parentPlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('department.name')" required>
          <el-input
            v-model="dialogForm.name"
            maxlength="64"
            :placeholder="t('department.namePlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('department.status')">
          <el-radio-group v-model="dialogForm.status">
            <el-radio :value="1">{{ t('department.statusEnabled') }}</el-radio>
            <el-radio :value="0">{{ t('department.statusDisabled') }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item :label="t('department.remark')">
          <el-input
            v-model="dialogForm.remark"
            type="textarea"
            :rows="3"
            maxlength="255"
            show-word-limit
            :placeholder="t('department.remarkPlaceholder')"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('department.cancel') }}</el-button>
        <el-button type="primary" :loading="saving" @click="submitDialog">{{ t('department.save') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Maximize2, Minimize2, Plus, RefreshCw, Settings } from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { departmentsService } from '@/services/department-admin'
import { ApiError } from '@/utils/request'
import type { DepartmentRecord } from '@/types/system-department'

type ColumnKey = 'name' | 'status' | 'createdAt' | 'remark'

const TOGGLE_COLUMNS: Array<{ key: ColumnKey; label: string }> = [
  { key: 'name', label: 'department.name' },
  { key: 'status', label: 'department.status' },
  { key: 'createdAt', label: 'department.createdAt' },
  { key: 'remark', label: 'department.remark' },
]
const treeProps = { label: 'name', children: 'children' }

const { t } = useI18n()

const rows = ref<DepartmentRecord[]>([])
const loading = ref(false)
const saving = ref(false)
const maximized = ref(false)
const tableRef = ref<{
  toggleRowExpansion: (row: DepartmentRecord, expanded: boolean) => void
} | null>(null)
/** Parent whose expansion state should be forced open after the next reload. */
let pendingExpandId: number | null = null

const columnVisibility = reactive<Record<ColumnKey, boolean>>({
  name: true,
  status: true,
  createdAt: true,
  remark: true,
})

const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const dialogForm = reactive({
  parentId: null as number | null,
  name: '',
  status: 1,
  remark: '',
})

const parentOptions = computed<DepartmentRecord[]>(() => {
  if (editingId.value === null) return rows.value
  const prune = (list: DepartmentRecord[]): DepartmentRecord[] =>
    list
      .filter((item) => item.id !== editingId.value)
      .map((item) => ({ ...item, children: prune(item.children) }))
  return prune(rows.value)
})

const hasChildren = (row: DepartmentRecord): boolean => (row.children?.length ?? 0) > 0

const formatDateTime = (value?: string | null): string => {
  if (!value) return '—'
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function findRow(list: DepartmentRecord[], id: number): DepartmentRecord | null {
  for (const item of list) {
    if (item.id === id) return item
    const found = findRow(item.children ?? [], id)
    if (found) return found
  }
  return null
}

function errorMessage(error: unknown, fallbackKey: string): string {
  if (error instanceof ApiError) {
    if (error.code === 42002) return t('department.duplicateName')
    if (error.code === 42003) return t('department.hasChildrenHint')
    if (error.code === 42004) return t('department.hasUsersHint')
    if (error.code === 42001 && error.status === 400) return t('department.required')
    if (error.message) return error.message
  }
  return error instanceof Error ? error.message : t(fallbackKey)
}

async function loadDepartments(): Promise<void> {
  loading.value = true
  try {
    rows.value = await departmentsService.list()
    if (pendingExpandId !== null) {
      const parentId = pendingExpandId
      pendingExpandId = null
      await nextTick()
      const parent = findRow(rows.value, parentId)
      if (parent) tableRef.value?.toggleRowExpansion(parent, true)
    }
  } catch (error) {
    ElMessage.error(errorMessage(error, 'department.loadFailed'))
  } finally {
    loading.value = false
  }
}

const openCreate = (parent?: DepartmentRecord): void => {
  editingId.value = null
  dialogForm.parentId = parent?.id ?? null
  dialogForm.name = ''
  dialogForm.status = 1
  dialogForm.remark = ''
  dialogVisible.value = true
}

const openEdit = (row: DepartmentRecord): void => {
  editingId.value = row.id
  dialogForm.parentId = row.parentId
  dialogForm.name = row.name
  dialogForm.status = row.status
  dialogForm.remark = row.remark ?? ''
  dialogVisible.value = true
}

const submitDialog = async (): Promise<void> => {
  const name = dialogForm.name.trim()
  if (!name) {
    ElMessage.warning(t('department.required'))
    return
  }
  if (name.length > 64) {
    ElMessage.warning(t('department.nameTooLong'))
    return
  }
  const payload = {
    parentId: dialogForm.parentId ?? null,
    name,
    status: dialogForm.status,
    remark: dialogForm.remark.trim() || null,
  }
  saving.value = true
  try {
    if (editingId.value === null) {
      await departmentsService.create(payload)
      ElMessage.success(t('department.createSuccess'))
      if (payload.parentId !== null) pendingExpandId = payload.parentId
    } else {
      await departmentsService.update(editingId.value, payload)
      ElMessage.success(t('department.updateSuccess'))
    }
    dialogVisible.value = false
    await loadDepartments()
  } catch (error) {
    ElMessage.error(errorMessage(error, 'department.saveFailed'))
  } finally {
    saving.value = false
  }
}

const onDelete = async (row: DepartmentRecord): Promise<void> => {
  if (hasChildren(row)) return
  try {
    await departmentsService.remove(row.id)
    ElMessage.success(t('department.deleteSuccess'))
    await loadDepartments()
  } catch (error) {
    ElMessage.error(errorMessage(error, 'department.deleteFailed'))
  }
}

onMounted(() => {
  void loadDepartments()
})
</script>

<style scoped lang="scss">
.department-page {
  min-height: 100%;
}

.table-card {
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

.department-table {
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

  :deep(.el-button.is-link.is-disabled) {
    color: var(--amms-text-muted);
  }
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

.dialog-full {
  width: 100%;
}
</style>
