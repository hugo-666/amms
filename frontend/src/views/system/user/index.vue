<template>
  <div class="user-page">
    <aside
      v-show="!deptCollapsed"
      ref="deptCardRef"
      class="dept-card"
      :style="{ width: `${deptWidth}px` }"
    >
      <div class="dept-head">
        <span class="dept-title">{{ t('user.orgStructure') }}</span>
      </div>
      <div class="dept-body">
        <el-input
          v-model="deptKeyword"
          class="dept-search"
          :placeholder="t('user.departmentSearch')"
          :prefix-icon="Search"
          clearable
        />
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
      </div>
      <button
        type="button"
        class="dept-collapse"
        :title="t('user.collapse')"
        :aria-label="t('user.collapse')"
        @click="deptCollapsed = true"
      >
        <ChevronLeft :size="14" />
      </button>
      <div
        class="dept-resizer"
        role="separator"
        aria-orientation="vertical"
        :aria-label="t('user.resizeDepartment')"
        @mousedown="startDeptResize"
      />
    </aside>
    <button
      v-show="deptCollapsed"
      type="button"
      class="dept-expand"
      :title="t('user.expand')"
      :aria-label="t('user.expand')"
      @click="deptCollapsed = false"
    >
      <ChevronRight :size="14" />
    </button>

    <section class="user-main">
      <div v-show="searchVisible" class="search-card">
        <div class="search-grid" :class="{ 'is-collapsed': !searchExpanded }">
          <div class="search-item">
            <span class="search-label">{{ t('user.account') }}</span>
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
              :type="searchToggleType"
              :title="t('user.searchToggle')"
              :icon="Search"
              :aria-pressed="searchVisible"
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
            v-if="columnVisibility.account"
            prop="username"
            :label="t('user.account')"
            min-width="120"
            show-overflow-tooltip
          />
          <el-table-column
            v-if="columnVisibility.username"
            :label="t('user.username')"
            min-width="130"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ localizedName(row) }}</template>
          </el-table-column>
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

    <el-drawer
      v-model="drawerVisible"
      :title="editingId === null ? t('user.createTitle') : t('user.editTitle')"
      size="600px"
      :close-on-click-modal="false"
      destroy-on-close
      class="user-drawer"
    >
      <el-form label-position="top" class="user-form" @submit.prevent>
        <div class="form-grid">
          <el-form-item :label="t('user.account')" required>
            <el-input
              v-model="dialogForm.username"
              :disabled="editingId !== null"
              :placeholder="t('user.usernamePlaceholder')"
              maxlength="32"
            />
            <div class="field-hint">{{ t('user.usernameHint') }}</div>
          </el-form-item>
          <el-form-item :label="t('user.username')" required>
            <el-input v-model="dialogForm.nickname" :placeholder="t('user.nicknamePlaceholder')" maxlength="64" />
          </el-form-item>
          <el-form-item :label="t('user.englishName')">
            <el-input
              v-model="dialogForm.englishName"
              :placeholder="t('user.englishNamePlaceholder')"
              maxlength="64"
            />
          </el-form-item>
          <el-form-item :label="t('user.employeeNo')">
            <el-input
              v-model="dialogForm.employeeNo"
              :placeholder="t('user.employeeNoPlaceholder')"
              maxlength="32"
            />
          </el-form-item>
          <el-form-item :label="t('user.userType')">
            <el-select v-model="dialogForm.userType" class="dialog-full">
              <el-option
                v-for="option in USER_TYPE_OPTIONS"
                :key="option"
                :label="userTypeLabel(option)"
                :value="option"
              />
            </el-select>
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
          <el-form-item :label="t('user.email')">
            <el-input v-model="dialogForm.email" :placeholder="t('user.emailPlaceholder')" maxlength="128" />
          </el-form-item>
          <el-form-item :label="t('user.phone')">
            <el-input v-model="dialogForm.phone" :placeholder="t('user.phonePlaceholder')" maxlength="32" />
          </el-form-item>
          <el-form-item :label="t('user.gender')">
            <el-select v-model="dialogForm.gender" class="dialog-full" clearable :placeholder="t('user.selectPlaceholder')">
              <el-option v-for="option in GENDER_OPTIONS" :key="option" :label="genderLabel(option)" :value="option" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('user.status')">
            <el-radio-group v-model="dialogForm.status">
              <el-radio :value="1">{{ t('user.statusEnabled') }}</el-radio>
              <el-radio :value="0">{{ t('user.statusDisabled') }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item :label="t('user.accountValidUntil')">
            <el-date-picker
              v-model="dialogForm.accountValidUntil"
              class="dialog-full"
              type="date"
              value-format="YYYY-MM-DD"
              :placeholder="t('user.accountValidUntilPlaceholder')"
            />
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
          <el-form-item :label="t('user.accountExpired')">
            <el-radio-group v-model="dialogForm.accountExpired">
              <el-radio :value="0">{{ t('user.no') }}</el-radio>
              <el-radio :value="1">{{ t('user.yes') }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item :label="t('user.accountLocked')">
            <el-radio-group v-model="dialogForm.accountLocked">
              <el-radio :value="0">{{ t('user.no') }}</el-radio>
              <el-radio :value="1">{{ t('user.yes') }}</el-radio>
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
        <div class="form-grid">
          <el-form-item :label="t('user.maintainer')">
            <el-input :model-value="dialogMaintainer" disabled />
          </el-form-item>
          <el-form-item :label="t('user.maintainTime')">
            <el-input :model-value="dialogMaintainTime" disabled />
          </el-form-item>
        </div>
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
        <el-button @click="drawerVisible = false">{{ t('user.cancel') }}</el-button>
        <el-button type="primary" :loading="saving" @click="submitDialog">{{ t('user.save') }}</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Maximize2,
  Minimize2,
  Plus,
  RefreshCw,
  Search,
  Settings,
} from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { systemUsersService } from '@/services/user-admin'
import { rolesService } from '@/services/roles'
import { usePermissionStore } from '@/stores/permission'
import { useUserStore } from '@/stores/user'
import type { RoleItem } from '@/types/role'
import type { DepartmentNode, SystemUserItem, SystemUserQuery, UserGender, UserType } from '@/types/system-user'

type ColumnKey = 'account' | 'username' | 'userId' | 'gender' | 'status' | 'remark' | 'createdAt'

const DEPT_WIDTH_KEY = 'amms-user-dept-width'
const DEPT_MIN_WIDTH = 180
const DEPT_MAX_WIDTH = 420
const PAGE_SIZES = [10, 20, 50, 100]
const GENDER_OPTIONS: UserGender[] = ['male', 'female', 'unknown']
const USER_TYPE_OPTIONS: UserType[] = ['general', 'auditor', 'administrator']
const USERNAME_PATTERN = /^[a-z][a-z0-9_.-]{1,31}$/
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const TOGGLE_COLUMNS: Array<{ key: ColumnKey; label: string }> = [
  { key: 'account', label: 'user.account' },
  { key: 'username', label: 'user.username' },
  { key: 'userId', label: 'user.userId' },
  { key: 'gender', label: 'user.gender' },
  { key: 'status', label: 'user.status' },
  { key: 'remark', label: 'user.remark' },
  { key: 'createdAt', label: 'user.createdAt' },
]
const treeProps = { label: 'name', children: 'children' }

const { t, locale } = useI18n()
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
const deptCardRef = ref<HTMLElement | null>(null)
const deptWidth = ref(loadStoredDeptWidth() ?? 220)
const deptCollapsed = ref(false)
const hasStoredDeptWidth = loadStoredDeptWidth() !== null
let deptResizeStartX = 0
let deptResizeStartWidth = 0
let measureCanvas: HTMLCanvasElement | null = null

const searchVisible = ref(true)
const searchExpanded = ref(true)
const maximized = ref(false)
const searchToggleType = computed<'primary' | undefined>(() =>
  searchVisible.value ? 'primary' : undefined
)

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
  account: true,
  username: true,
  userId: true,
  gender: true,
  status: true,
  remark: true,
  createdAt: true,
})

const drawerVisible = ref(false)
const editingId = ref<number | null>(null)
const maintainer = ref('')
const maintainTime = ref('')
const dialogForm = reactive({
  username: '',
  nickname: '',
  englishName: '',
  employeeNo: '',
  userType: 'general' as UserType,
  email: '',
  phone: '',
  accountValidUntil: null as string | null,
  accountExpired: 0,
  accountLocked: 0,
  password: '',
  gender: '' as '' | UserGender,
  status: 1,
  departmentId: null as number | null,
  remark: '',
  roleCodes: [] as string[],
})

const dialogMaintainer = computed(() => maintainer.value || userStore.currentUser?.nickname || userStore.username || '—')
const dialogMaintainTime = computed(() => maintainTime.value || '—')

watch(deptKeyword, (value) => {
  deptTreeRef.value?.filter(value.trim())
})

const genderLabel = (gender?: string | null): string => {
  if (gender === 'male') return t('user.genderMale')
  if (gender === 'female') return t('user.genderFemale')
  if (gender === 'unknown') return t('user.genderUnknown')
  return '—'
}

const userTypeLabel = (type?: string | null): string => {
  if (type === 'auditor') return t('user.userTypeAuditor')
  if (type === 'administrator') return t('user.userTypeAdministrator')
  return t('user.userTypeGeneral')
}

/** Display name matching the active UI language: Chinese name for zh, English name for en. */
const localizedName = (row: SystemUserItem): string => {
  if (String(locale.value).toLowerCase().startsWith('en')) {
    return row.englishName || row.nickname || '—'
  }
  return row.nickname || row.englishName || '—'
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

function loadStoredDeptWidth(): number | null {
  try {
    const raw = localStorage.getItem(DEPT_WIDTH_KEY)
    if (!raw) return null
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) return null
    return Math.min(DEPT_MAX_WIDTH, Math.max(DEPT_MIN_WIDTH, Math.round(parsed)))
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

/** Default panel width that fits the longest department label without truncation. */
function computeDeptWidth(nodes: DepartmentNode[]): number {
  const font = '13px "Helvetica Neue", Helvetica, "PingFang SC", "Microsoft YaHei", Arial, sans-serif'
  let max = 0
  const walk = (list: DepartmentNode[], depth: number): void => {
    for (const node of list) {
      // depth indent + expand caret + label, then card paddings / scrollbar allowance.
      const content = depth * 18 + 26 + measureTextWidth(node.name, font)
      max = Math.max(max, content)
      if (node.children?.length) walk(node.children, depth + 1)
    }
  }
  walk(nodes, 0)
  return Math.round(Math.min(DEPT_MAX_WIDTH, Math.max(DEPT_MIN_WIDTH, max + 44)))
}

/** Measure rendered labels (scrollWidth includes the ellipsized remainder) so nothing is clipped. */
function measureDeptWidthFromDom(): number | null {
  const card = deptCardRef.value
  if (!card) return null
  const cardRect = card.getBoundingClientRect()
  if (cardRect.width <= 0) return null
  const labels = card.querySelectorAll<HTMLElement>('.dept-tree .el-tree-node__label')
  if (!labels.length) return null
  let required = 0
  labels.forEach((label) => {
    const rect = label.getBoundingClientRect()
    if (rect.width <= 0) return
    const left = rect.left - cardRect.left
    required = Math.max(required, left + label.scrollWidth)
  })
  if (required <= 0) return null
  // .dept-body right padding (12) + card border (1) + room for the tree scrollbar (14)
  return Math.round(Math.min(DEPT_MAX_WIDTH, Math.max(DEPT_MIN_WIDTH, required + 27)))
}

async function applyDefaultDeptWidth(): Promise<void> {
  deptWidth.value = computeDeptWidth(departments.value)
  await nextTick()
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  const measured = measureDeptWidthFromDom()
  if (measured != null) deptWidth.value = measured
}

function onDeptResizeMove(event: MouseEvent): void {
  const next = deptResizeStartWidth + event.clientX - deptResizeStartX
  deptWidth.value = Math.round(Math.min(DEPT_MAX_WIDTH, Math.max(DEPT_MIN_WIDTH, next)))
}

function stopDeptResize(): void {
  document.removeEventListener('mousemove', onDeptResizeMove)
  document.removeEventListener('mouseup', stopDeptResize)
  document.body.classList.remove('is-resizing-dept')
  try {
    localStorage.setItem(DEPT_WIDTH_KEY, String(deptWidth.value))
  } catch {
    // Storage may be unavailable (private mode); resizing still works for this session.
  }
}

function startDeptResize(event: MouseEvent): void {
  event.preventDefault()
  deptResizeStartX = event.clientX
  deptResizeStartWidth = deptWidth.value
  document.addEventListener('mousemove', onDeptResizeMove)
  document.addEventListener('mouseup', stopDeptResize)
  document.body.classList.add('is-resizing-dept')
}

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
    if (!hasStoredDeptWidth && departments.value.length) {
      await applyDefaultDeptWidth()
    }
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
  dialogForm.englishName = ''
  dialogForm.employeeNo = ''
  dialogForm.userType = 'general'
  dialogForm.email = ''
  dialogForm.phone = ''
  dialogForm.accountValidUntil = null
  dialogForm.accountExpired = 0
  dialogForm.accountLocked = 0
  dialogForm.password = ''
  dialogForm.gender = ''
  dialogForm.status = 1
  dialogForm.departmentId = activeDeptId.value
  dialogForm.remark = ''
  dialogForm.roleCodes = []
  maintainer.value = userStore.username || '—'
  maintainTime.value = ''
  drawerVisible.value = true
}

const openEdit = (row: SystemUserItem): void => {
  editingId.value = row.id
  dialogForm.username = row.username
  dialogForm.nickname = row.nickname
  dialogForm.englishName = row.englishName ?? ''
  dialogForm.employeeNo = row.employeeNo ?? ''
  dialogForm.userType = row.userType ?? 'general'
  dialogForm.email = row.email ?? ''
  dialogForm.phone = row.phone ?? ''
  dialogForm.accountValidUntil = row.accountValidUntil ?? null
  dialogForm.accountExpired = row.accountExpired ?? 0
  dialogForm.accountLocked = row.accountLocked ?? 0
  dialogForm.password = ''
  dialogForm.gender = row.gender ?? ''
  dialogForm.status = row.status
  dialogForm.departmentId = row.departmentId
  dialogForm.remark = row.remark ?? ''
  dialogForm.roleCodes = [...row.roleCodes]
  maintainer.value = row.updatedBy || '—'
  maintainTime.value = formatDateTime(row.updatedAt)
  drawerVisible.value = true
}

const submitDialog = async (): Promise<void> => {
  const username = dialogForm.username.trim()
  const nickname = dialogForm.nickname.trim()
  const password = dialogForm.password.trim()
  const email = dialogForm.email.trim()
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
  if (email && !EMAIL_PATTERN.test(email)) {
    ElMessage.warning(t('user.invalidEmail'))
    return
  }
  const shared = {
    nickname,
    englishName: dialogForm.englishName.trim() || null,
    employeeNo: dialogForm.employeeNo.trim() || null,
    userType: dialogForm.userType,
    email: email || null,
    phone: dialogForm.phone.trim() || null,
    accountValidUntil: dialogForm.accountValidUntil || null,
    accountExpired: dialogForm.accountExpired,
    accountLocked: dialogForm.accountLocked,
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
    drawerVisible.value = false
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

onBeforeUnmount(() => {
  stopDeptResize()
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
  position: relative;
  flex: 0 0 auto;
  min-width: 180px;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius);
}

.dept-head {
  flex: 0 0 auto;
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--amms-border);
}

.dept-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--amms-text-main);
}

.dept-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  overflow: hidden;
}

.dept-search {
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

.dept-tree {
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

.dept-collapse,
.dept-expand {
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

.dept-collapse {
  position: absolute;
  top: 50%;
  right: -10px;
  z-index: 4;
  transform: translateY(-50%);
}

.dept-expand {
  flex: 0 0 18px;
  align-self: center;
  margin-left: -6px;
}

.dept-resizer {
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

:global(body.is-resizing-dept) {
  cursor: col-resize;
  user-select: none;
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

.user-form {
  :deep(.el-form-item) {
    margin-bottom: 16px;
  }
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}
</style>
