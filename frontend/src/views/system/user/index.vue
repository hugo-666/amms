<template>
  <div class="user-page">
    <aside class="dept-card">
      <el-input v-model="deptKeyword" class="dept-search" :placeholder="t('user.departmentSearch')" clearable>
        <template #suffix>
          <Search :size="15" class="dept-search-icon" />
        </template>
      </el-input>
      <el-tree
        ref="deptTreeRef"
        class="dept-tree"
        :data="departments"
        :props="treeProps"
        node-key="id"
        default-expand-all
        highlight-current
        :expand-on-click-node="false"
        :filter-node-method="filterDepartment"
        @node-click="onDepartmentClick"
      />
    </aside>

    <section class="user-main">
      <div v-show="searchVisible" class="search-card">
        <div class="search-grid" :class="{ 'is-collapsed': !searchExpanded }">
          <div class="search-item">
            <span class="search-label">{{ t('user.username') }}</span>
            <el-input
              v-model="form.username"
              :placeholder="t('user.placeholder')"
              clearable
              @keyup.enter="submitSearch"
            />
          </div>
          <div class="search-item">
            <span class="search-label">{{ t('user.userId') }}</span>
            <el-input
              v-model="form.userId"
              :placeholder="t('user.placeholder')"
              clearable
              @keyup.enter="submitSearch"
            />
          </div>
          <div class="search-item">
            <span class="search-label">{{ t('user.gender') }}</span>
            <el-select v-model="form.gender" :placeholder="t('user.selectPlaceholder')" clearable>
              <el-option v-for="option in GENDER_OPTIONS" :key="option" :label="genderLabel(option)" :value="option" />
            </el-select>
          </div>
          <div class="search-item search-item--extra">
            <span class="search-label">{{ t('user.status') }}</span>
            <el-select v-model="form.status" :placeholder="t('user.selectPlaceholder')" clearable>
              <el-option :label="t('user.statusEnabled')" :value="1" />
              <el-option :label="t('user.statusDisabled')" :value="0" />
            </el-select>
          </div>
          <div class="search-item search-item--extra">
            <span class="search-label">{{ t('user.remark') }}</span>
            <el-input
              v-model="form.remark"
              :placeholder="t('user.placeholder')"
              clearable
              @keyup.enter="submitSearch"
            />
          </div>
          <div class="search-item search-item--extra">
            <span class="search-label">{{ t('user.createdAt') }}</span>
            <el-date-picker
              v-model="form.dateRange"
              class="search-date"
              type="daterange"
              value-format="YYYY-MM-DD"
              range-separator="→"
              :start-placeholder="t('user.startDate')"
              :end-placeholder="t('user.endDate')"
            />
          </div>
          <div class="search-actions">
            <el-button @click="resetSearch">{{ t('user.reset') }}</el-button>
            <el-button type="primary" @click="submitSearch">{{ t('user.search') }}</el-button>
            <el-button link type="primary" class="collapse-btn" @click="searchExpanded = !searchExpanded">
              {{ searchExpanded ? t('user.collapse') : t('user.expand') }}
              <ChevronUp v-if="searchExpanded" :size="14" />
              <ChevronDown v-else :size="14" />
            </el-button>
          </div>
        </div>
      </div>

      <div class="table-card" :class="{ 'is-maximized': maximized }">
        <div class="table-head">
          <h2 class="table-title">{{ t('user.listTitle') }}</h2>
          <div class="table-tools">
            <el-button v-permission="PERMISSIONS.systemUserCreate" type="primary" :icon="Plus" @click="openCreate">
              {{ t('user.add') }}
            </el-button>
            <el-button
              circle
              :title="t('user.searchToggle')"
              :icon="Search"
              @click="searchVisible = !searchVisible"
            />
            <el-button circle :title="t('user.refresh')" :icon="RefreshCw" @click="loadUsers" />
            <el-button
              circle
              :title="maximized ? t('user.restore') : t('user.maximize')"
              :icon="maximized ? Minimize2 : Maximize2"
              @click="maximized = !maximized"
            />
            <el-popover placement="bottom-end" :width="170" trigger="click">
              <template #reference>
                <el-button circle :title="t('user.columnSettings')" :icon="Settings" />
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
          :data="users"
          class="user-table"
          row-key="id"
          :height="maximized ? 'calc(100vh - 236px)' : undefined"
        >
          <el-table-column
            v-if="columnVisibility.username"
            prop="username"
            :label="t('user.username')"
            min-width="130"
          />
          <el-table-column
            v-if="columnVisibility.userId"
            prop="id"
            :label="t('user.userId')"
            width="100"
          />
          <el-table-column v-if="columnVisibility.gender" :label="t('user.gender')" width="90">
            <template #default="{ row }">{{ genderLabel(row.gender) }}</template>
          </el-table-column>
          <el-table-column v-if="columnVisibility.status" :label="t('user.status')" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small" effect="light">
                {{ row.status === 1 ? t('user.statusEnabled') : t('user.statusDisabled') }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column
            v-if="columnVisibility.remark"
            :label="t('user.remark')"
            min-width="170"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ row.remark || '—' }}</template>
          </el-table-column>
          <el-table-column v-if="columnVisibility.createdAt" :label="t('user.createdAt')" width="180">
            <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
          </el-table-column>
          <el-table-column :label="t('user.actions')" width="140" fixed="right">
            <template #default="{ row }">
              <el-button v-permission="PERMISSIONS.systemUserUpdate" link type="primary" @click="openEdit(row)">
                {{ t('user.edit') }}
              </el-button>
              <el-popconfirm
                :title="t('user.deleteConfirm', { username: row.username })"
                :confirm-button-text="t('user.delete')"
                :cancel-button-text="t('user.cancel')"
                :disabled="isProtectedUser(row)"
                @confirm="onDelete(row)"
              >
                <template #reference>
                  <el-button
                    v-permission="PERMISSIONS.systemUserDelete"
                    link
                    type="danger"
                    :disabled="isProtectedUser(row)"
                    :title="isProtectedUser(row) ? t('user.protectedHint') : undefined"
                  >
                    {{ t('user.delete') }}
                  </el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>

        <div class="table-foot">
          <div class="foot-info">
            <span class="foot-total">{{ t('user.total', { total }) }}</span>
            <el-select
              :model-value="query.pageSize"
              size="small"
              class="foot-size"
              @change="onPageSizeChange"
            >
              <el-option
                v-for="size in PAGE_SIZES"
                :key="size"
                :label="t('user.pageSize', { size })"
                :value="size"
              />
            </el-select>
          </div>
          <el-pagination
            :current-page="query.page"
            :page-size="query.pageSize"
            :total="total"
            layout="prev, pager, next"
            background
            @current-change="onPageChange"
          />
        </div>
      </div>
    </section>

    <el-dialog
      v-model="dialogVisible"
      :title="editingId === null ? t('user.createTitle') : t('user.editTitle')"
      width="560px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form label-position="top" @submit.prevent>
        <el-form-item :label="t('user.username')" required>
          <el-input
            v-model="dialogForm.username"
            :disabled="editingId !== null"
            :placeholder="t('user.usernamePlaceholder')"
            maxlength="32"
          />
          <div class="field-hint">{{ t('user.usernameHint') }}</div>
        </el-form-item>
        <el-form-item :label="t('user.nickname')" required>
          <el-input v-model="dialogForm.nickname" :placeholder="t('user.nicknamePlaceholder')" maxlength="64" />
        </el-form-item>
        <el-form-item :label="t('user.password')" :required="editingId === null">
          <el-input
            v-model="dialogForm.password"
            type="password"
            show-password
            autocomplete="new-password"
            maxlength="64"
            :placeholder="editingId === null ? t('user.passwordCreatePlaceholder') : t('user.passwordEditPlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('user.department')">
          <el-tree-select
            v-model="dialogForm.departmentId"
            class="dialog-full"
            :data="departments"
            :props="treeProps"
            node-key="id"
            check-strictly
            clearable
            default-expand-all
            :render-after-expand="false"
            :placeholder="t('user.departmentPlaceholder')"
          />
        </el-form-item>
        <div class="dialog-row">
          <el-form-item :label="t('user.gender')">
            <el-select
              v-model="dialogForm.gender"
              class="dialog-full"
              clearable
              :placeholder="t('user.selectPlaceholder')"
            >
              <el-option v-for="option in GENDER_OPTIONS" :key="option" :label="genderLabel(option)" :value="option" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('user.status')">
            <el-radio-group v-model="dialogForm.status">
              <el-radio :value="1">{{ t('user.statusEnabled') }}</el-radio>
              <el-radio :value="0">{{ t('user.statusDisabled') }}</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>
        <el-form-item :label="t('user.roles')">
          <el-select
            v-model="dialogForm.roleCodes"
            class="dialog-full"
            multiple
            collapse-tags
            collapse-tags-tooltip
            :placeholder="t('user.rolesPlaceholder')"
          >
            <el-option v-for="role in roleOptions" :key="role.code" :label="role.name" :value="role.code" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('user.remark')">
          <el-input
            v-model="dialogForm.remark"
            type="textarea"
            :rows="2"
            maxlength="255"
            :placeholder="t('user.remarkPlaceholder')"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('user.cancel') }}</el-button>
        <el-button type="primary" :loading="saving" @click="submitDialog">{{ t('user.save') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { ChevronDown, ChevronUp, Maximize2, Minimize2, Plus, RefreshCw, Search, Settings } from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { systemUsersService } from '@/services/user-admin'
import { rolesService } from '@/services/roles'
import { usePermissionStore } from '@/stores/permission'
import { useUserStore } from '@/stores/user'
import type { RoleItem } from '@/types/role'
import type { DepartmentNode, SystemUserItem, SystemUserQuery, UserGender } from '@/types/system-user'

type ColumnKey = 'username' | 'userId' | 'gender' | 'status' | 'remark' | 'createdAt'

const PAGE_SIZES = [10, 20, 50, 100]
const GENDER_OPTIONS: UserGender[] = ['male', 'female', 'unknown']
const USERNAME_PATTERN = /^[a-z][a-z0-9_.-]{1,31}$/
const TOGGLE_COLUMNS: Array<{ key: ColumnKey; label: string }> = [
  { key: 'username', label: 'user.username' },
  { key: 'userId', label: 'user.userId' },
  { key: 'gender', label: 'user.gender' },
  { key: 'status', label: 'user.status' },
  { key: 'remark', label: 'user.remark' },
  { key: 'createdAt', label: 'user.createdAt' },
]
const treeProps = { label: 'name', children: 'children' }

const { t } = useI18n()
const permissionStore = usePermissionStore()
const userStore = useUserStore()

const users = ref<SystemUserItem[]>([])
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const departments = ref<DepartmentNode[]>([])
const roleOptions = ref<RoleItem[]>([])

const deptKeyword = ref('')
const activeDeptId = ref<number | null>(null)
const deptTreeRef = ref<{
  filter: (value: string) => void
  setCurrentKey: (key: number | null) => void
} | null>(null)

const searchVisible = ref(true)
const searchExpanded = ref(true)
const maximized = ref(false)

const query = reactive({
  page: 1,
  pageSize: 20,
  username: '',
  userId: '',
  gender: '' as '' | UserGender,
  status: '' as '' | number,
  remark: '',
  createdFrom: '',
  createdTo: '',
  departmentId: null as number | null,
})
const form = reactive({
  username: '',
  userId: '',
  gender: '' as '' | UserGender,
  status: '' as '' | number,
  remark: '',
  dateRange: null as string[] | null,
})

const columnVisibility = reactive<Record<ColumnKey, boolean>>({
  username: true,
  userId: true,
  gender: true,
  status: true,
  remark: true,
  createdAt: true,
})

const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const dialogForm = reactive({
  username: '',
  nickname: '',
  password: '',
  gender: '' as '' | UserGender,
  status: 1,
  departmentId: null as number | null,
  remark: '',
  roleCodes: [] as string[],
})

watch(deptKeyword, (value) => {
  deptTreeRef.value?.filter(value.trim())
})

const genderLabel = (gender?: string | null): string => {
  if (gender === 'male') return t('user.genderMale')
  if (gender === 'female') return t('user.genderFemale')
  if (gender === 'unknown') return t('user.genderUnknown')
  return '—'
}

const formatDateTime = (value?: string | null): string => {
  if (!value) return '—'
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

const filterDepartment = (value: string, data: Record<string, unknown>): boolean => {
  if (!value) return true
  return String(data.name ?? '').toLowerCase().includes(value.toLowerCase())
}

const isProtectedUser = (row: SystemUserItem): boolean =>
  row.username === 'admin' ||
  row.username === userStore.currentUser?.username ||
  row.username === userStore.username

function buildQuery(): SystemUserQuery {
  const result: SystemUserQuery = { page: query.page, pageSize: query.pageSize }
  if (query.username) result.username = query.username
  if (query.remark) result.remark = query.remark
  if (query.gender) result.gender = query.gender
  if (query.status !== '') result.status = Number(query.status)
  if (query.createdFrom) result.createdFrom = query.createdFrom
  if (query.createdTo) result.createdTo = query.createdTo
  if (query.departmentId != null) result.departmentId = query.departmentId
  if (query.userId) {
    const parsedId = Number(query.userId)
    if (Number.isInteger(parsedId) && parsedId > 0) result.userId = parsedId
  }
  return result
}

async function loadUsers(): Promise<void> {
  loading.value = true
  try {
    const page = await systemUsersService.page(buildQuery())
    users.value = page.records
    total.value = page.total
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('user.loadFailed'))
  } finally {
    loading.value = false
  }
}

async function loadDepartments(): Promise<void> {
  try {
    departments.value = await systemUsersService.departments()
  } catch {
    departments.value = []
  }
}

async function loadRoles(): Promise<void> {
  try {
    roleOptions.value = await rolesService.list()
  } catch {
    roleOptions.value = []
  }
}

const submitSearch = (): void => {
  query.username = form.username.trim()
  query.remark = form.remark.trim()
  query.userId = form.userId.trim()
  query.gender = form.gender || ''
  query.status = form.status === '' ? '' : form.status
  query.createdFrom = form.dateRange?.[0] ?? ''
  query.createdTo = form.dateRange?.[1] ?? ''
  query.page = 1
  void loadUsers()
}

const resetSearch = (): void => {
  form.username = ''
  form.userId = ''
  form.gender = ''
  form.status = ''
  form.remark = ''
  form.dateRange = null
  query.username = ''
  query.userId = ''
  query.gender = ''
  query.status = ''
  query.remark = ''
  query.createdFrom = ''
  query.createdTo = ''
  query.page = 1
  void loadUsers()
}

const onDepartmentClick = (data: DepartmentNode): void => {
  if (activeDeptId.value === data.id) {
    activeDeptId.value = null
    query.departmentId = null
    deptTreeRef.value?.setCurrentKey(null)
  } else {
    activeDeptId.value = data.id
    query.departmentId = data.id
  }
  query.page = 1
  void loadUsers()
}

const onPageChange = (page: number): void => {
  query.page = page
  void loadUsers()
}

const onPageSizeChange = (size: number): void => {
  query.pageSize = size
  query.page = 1
  void loadUsers()
}

const openCreate = (): void => {
  editingId.value = null
  dialogForm.username = ''
  dialogForm.nickname = ''
  dialogForm.password = ''
  dialogForm.gender = ''
  dialogForm.status = 1
  dialogForm.departmentId = activeDeptId.value
  dialogForm.remark = ''
  dialogForm.roleCodes = []
  dialogVisible.value = true
}

const openEdit = (row: SystemUserItem): void => {
  editingId.value = row.id
  dialogForm.username = row.username
  dialogForm.nickname = row.nickname
  dialogForm.password = ''
  dialogForm.gender = row.gender ?? ''
  dialogForm.status = row.status
  dialogForm.departmentId = row.departmentId
  dialogForm.remark = row.remark ?? ''
  dialogForm.roleCodes = [...row.roleCodes]
  dialogVisible.value = true
}

const submitDialog = async (): Promise<void> => {
  const username = dialogForm.username.trim()
  const nickname = dialogForm.nickname.trim()
  const password = dialogForm.password.trim()
  if (editingId.value === null) {
    if (!USERNAME_PATTERN.test(username)) {
      ElMessage.warning(t('user.invalidUsername'))
      return
    }
    if (!nickname) {
      ElMessage.warning(t('user.required'))
      return
    }
    if (password.length < 6) {
      ElMessage.warning(t('user.invalidPassword'))
      return
    }
  } else {
    if (!nickname) {
      ElMessage.warning(t('user.required'))
      return
    }
    if (password && password.length < 6) {
      ElMessage.warning(t('user.invalidPassword'))
      return
    }
  }
  const shared = {
    nickname,
    gender: dialogForm.gender || null,
    status: dialogForm.status,
    departmentId: dialogForm.departmentId ?? null,
    remark: dialogForm.remark.trim() || null,
    roleCodes: [...dialogForm.roleCodes],
  }
  saving.value = true
  try {
    if (editingId.value === null) {
      await systemUsersService.create({ username, password, ...shared })
      ElMessage.success(t('user.createSuccess'))
      query.page = 1
    } else {
      await systemUsersService.update(editingId.value, { password: password || null, ...shared })
      ElMessage.success(t('user.updateSuccess'))
    }
    dialogVisible.value = false
    await loadUsers()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('user.saveFailed'))
  } finally {
    saving.value = false
  }
}

const onDelete = async (row: SystemUserItem): Promise<void> => {
  if (isProtectedUser(row)) return
  try {
    await systemUsersService.remove(row.id)
    ElMessage.success(t('user.deleteSuccess'))
    if (users.value.length === 1 && query.page > 1) query.page -= 1
    await loadUsers()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('user.deleteFailed'))
  }
}

onMounted(() => {
  void loadDepartments()
  if (permissionStore.hasPermission(PERMISSIONS.systemRoleList)) void loadRoles()
  void loadUsers()
})
</script>

<style scoped lang="scss">
.user-page {
  display: flex;
  align-items: stretch;
  gap: 12px;
  min-height: 100%;
}

.dept-card {
  flex: 0 0 220px;
  width: 220px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius);
}

.dept-search {
  width: 100%;
}

.dept-search-icon {
  color: var(--amms-text-muted);
}

.dept-tree {
  flex: 1;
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

  :deep(.el-tree-node:focus > .el-tree-node__content) {
    background: transparent;
  }

  :deep(.el-tree-node.is-current > .el-tree-node__content) {
    background: color-mix(in srgb, var(--amms-primary) 12%, transparent);
    color: var(--amms-primary);
    font-weight: 500;
  }
}

.user-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.search-card,
.table-card {
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius);
}

.search-card {
  padding: 16px 16px 10px;
}

.search-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px 24px;
  align-items: center;

  &.is-collapsed .search-item--extra {
    display: none;
  }
}

.search-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-date-editor) {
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

.search-date {
  width: 100%;
}

.search-actions {
  grid-column: 3;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;

  .el-button + .el-button {
    margin-left: 0;
  }
}

.collapse-btn {
  gap: 2px;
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

.user-table {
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
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
}

.foot-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.foot-total {
  font-size: 13px;
  color: var(--amms-text-secondary);
}

.foot-size {
  width: 110px;
}

.field-hint {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--amms-text-secondary);
}

.dialog-full {
  width: 100%;
}

.dialog-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
</style>
