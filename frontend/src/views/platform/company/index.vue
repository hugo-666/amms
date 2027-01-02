<template>
  <div class="platform-page">
    <div class="table-card">
      <div class="table-head">
        <div class="table-heading">
          <h2 class="table-title">{{ t('menu.company') }}</h2>
          <p class="table-subtitle">{{ t('platform.subtitle') }}</p>
        </div>
        <div class="table-tools">
          <el-select
            v-model="selectedId"
            :placeholder="t('platform.company.selectTenant')"
            class="tenant-select"
            @change="loadCompanies"
          >
            <el-option
              v-for="tenant in businessTenants"
              :key="tenant.id"
              :label="`${tenant.code} — ${tenant.name}`"
              :value="tenant.id"
            />
          </el-select>
          <el-button
            v-permission="PERMISSIONS.platformCompanyCreate"
            type="primary"
            :icon="Plus"
            :disabled="selectedId == null"
            @click="openCreate()"
          >
            {{ t('platform.company.create') }}
          </el-button>
          <el-button circle :icon="RefreshCw" :title="t('common.action.list')" @click="reload" />
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="tree"
        class="platform-table"
        row-key="id"
        :tree-props="{ children: 'children' }"
        default-expand-all
      >
        <el-table-column :label="t('platform.company.name')" min-width="240">
          <template #default="{ row }">
            <div class="company-names">
              <span class="company-name">{{ row.name }}</span>
              <span v-if="row.nameEn" class="company-name-en">{{ row.nameEn }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="code" :label="t('platform.company.code')" min-width="160" />
        <el-table-column :label="t('platform.company.type')" width="130">
          <template #default="{ row }">
            <el-tag size="small" :type="row.companyType === 'headquarters' ? 'primary' : 'info'">
              {{ t(`platform.company.type${typeSuffix(row.companyType)}`) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="t('platform.company.users')" width="90" align="right">
          <template #default="{ row }">{{ row.userCount }}</template>
        </el-table-column>
        <el-table-column prop="sort" :label="t('platform.company.sort')" width="80" align="right" />
        <el-table-column :label="t('platform.company.status')" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? t('platform.tenant.enabled') : t('platform.tenant.disabled') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="t('role.actions')" width="260" fixed="right">
          <template #default="{ row }">
            <div class="company-actions">
              <el-button
                v-permission="PERMISSIONS.platformCompanyCreate"
                text
                type="primary"
                size="small"
                @click="openCreate(row)"
              >
                {{ t('common.action.create') }}
              </el-button>
              <el-button
                v-permission="PERMISSIONS.platformCompanyUpdate"
                text
                type="primary"
                size="small"
                @click="openEdit(row)"
              >
                {{ t('common.action.update') }}
              </el-button>
              <el-button
                v-permission="PERMISSIONS.platformCompanyDelete"
                text
                type="danger"
                size="small"
                @click="remove(row)"
              >
                {{ t('common.action.delete') }}
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogOpen"
      :title="editing ? t('platform.company.edit') : t('platform.company.create')"
      width="480px"
      destroy-on-close
    >
      <el-form label-width="120px">
        <el-form-item :label="t('platform.company.parent')">
          <el-select v-model="form.parentId" clearable :placeholder="t('platform.company.none')" class="full">
            <el-option :label="t('platform.company.none')" :value="null" />
            <el-option
              v-for="item in parentOptions"
              :key="item.id"
              :label="`${item.name} (${item.code})`"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('platform.company.code')" required>
          <el-input v-model="form.code" />
        </el-form-item>
        <el-form-item :label="t('platform.company.name')" required>
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item :label="t('platform.company.nameEn')">
          <el-input v-model="form.nameEn" />
        </el-form-item>
        <el-form-item :label="t('platform.company.type')" required>
          <el-select v-model="form.companyType" class="full">
            <el-option :label="t('platform.company.typeHeadquarters')" value="headquarters" />
            <el-option :label="t('platform.company.typeSubsidiary')" value="subsidiary" />
            <el-option :label="t('platform.company.typeBranch')" value="branch" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('platform.company.status')">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">{{ t('platform.tenant.enabled') }}</el-radio>
            <el-radio :value="0">{{ t('platform.tenant.disabled') }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item :label="t('platform.company.sort')">
          <el-input-number v-model="form.sort" :min="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogOpen = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" :loading="saving" @click="submit">
          {{ editing ? t('common.action.update') : t('common.action.create') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, RefreshCw } from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { platformService } from '@/services/platform-admin'
import type { CompanyItem, TenantItem } from '@/types/platform'

interface CompanyTreeNode extends CompanyItem {
  children?: CompanyTreeNode[]
}

const { t } = useI18n()
const route = useRoute()
const tenants = ref<TenantItem[]>([])
const selectedId = ref<number | null>(null)
const companies = ref<CompanyItem[]>([])
const loading = ref(false)
const saving = ref(false)
const dialogOpen = ref(false)
const editing = ref<CompanyItem | null>(null)
const form = reactive({
  parentId: null as number | null,
  code: '', name: '', nameEn: '',
  companyType: 'subsidiary' as CompanyItem['companyType'],
  status: 1, sort: 0,
})

const businessTenants = computed(() => tenants.value.filter((item) => !item.platform))

const tree = computed<CompanyTreeNode[]>(() => {
  const byId = new Map<number, CompanyTreeNode>()
  for (const item of companies.value) byId.set(item.id, { ...item, children: [] })
  const roots: CompanyTreeNode[] = []
  for (const node of byId.values()) {
    const parent = node.parentId != null ? byId.get(node.parentId) : undefined
    if (parent) parent.children!.push(node)
    else roots.push(node)
  }
  const clean = (nodes: CompanyTreeNode[]): CompanyTreeNode[] =>
    nodes.map((node) => ({
      ...node,
      children: node.children?.length ? clean(node.children) : undefined,
    }))
  return clean(roots)
})

const parentOptions = computed(() => {
  if (!editing.value) return companies.value
  const excluded = new Set<number>([editing.value.id])
  let changed = true
  while (changed) {
    changed = false
    for (const item of companies.value) {
      if (item.parentId != null && excluded.has(item.parentId) && !excluded.has(item.id)) {
        excluded.add(item.id)
        changed = true
      }
    }
  }
  return companies.value.filter((item) => !excluded.has(item.id))
})

const typeSuffix = (type: CompanyItem['companyType']) =>
  type === 'headquarters' ? 'Headquarters' : type === 'subsidiary' ? 'Subsidiary' : 'Branch'

async function reload(): Promise<void> {
  try {
    tenants.value = await platformService.tenants()
    const fromQuery = Number(route.query.tenantId)
    const preferred = businessTenants.value.find((item) => item.id === fromQuery)
    if (preferred) selectedId.value = preferred.id
    else if (selectedId.value == null || !businessTenants.value.some((item) => item.id === selectedId.value)) {
      selectedId.value = businessTenants.value[0]?.id ?? null
    }
    await loadCompanies()
  } catch {
    ElMessage.error(t('common.requestFailed'))
  }
}

async function loadCompanies(): Promise<void> {
  companies.value = []
  if (selectedId.value == null) return
  loading.value = true
  try {
    companies.value = await platformService.companies(selectedId.value)
  } catch {
    ElMessage.error(t('common.requestFailed'))
  } finally {
    loading.value = false
  }
}

function openCreate(parent?: CompanyItem): void {
  editing.value = null
  Object.assign(form, {
    parentId: parent?.id ?? null,
    code: '', name: '', nameEn: '',
    companyType: parent ? 'subsidiary' : 'headquarters',
    status: 1, sort: 0,
  })
  dialogOpen.value = true
}

function openEdit(row: CompanyItem): void {
  editing.value = row
  Object.assign(form, {
    parentId: row.parentId ?? null,
    code: row.code, name: row.name, nameEn: row.nameEn ?? '',
    companyType: row.companyType, status: row.status, sort: row.sort,
  })
  dialogOpen.value = true
}

async function submit(): Promise<void> {
  if (selectedId.value == null || !form.code.trim() || !form.name.trim()) return
  const payload = {
    parentId: form.parentId,
    code: form.code.trim(),
    name: form.name.trim(),
    nameEn: form.nameEn.trim() || null,
    companyType: form.companyType,
    status: form.status,
    sort: form.sort,
  }
  saving.value = true
  try {
    if (editing.value) await platformService.updateCompany(editing.value.id, payload)
    else await platformService.createCompany(selectedId.value, payload)
    ElMessage.success(t('platform.company.saved'))
    dialogOpen.value = false
    await loadCompanies()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('common.requestFailed'))
  } finally {
    saving.value = false
  }
}

async function remove(row: CompanyItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      t('platform.company.deleteConfirm', { code: row.code }),
      t('common.action.delete'),
      { type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await platformService.deleteCompany(row.id)
    ElMessage.success(t('platform.company.deleted'))
    await loadCompanies()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('common.requestFailed'))
  }
}

onMounted(() => void reload())
</script>

<style scoped lang="scss">
.platform-page { padding: 16px; }
.table-card {
  background: var(--amms-bg);
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius);
  overflow: hidden;
}
.table-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--amms-border);
}
.table-title { margin: 0; font-size: 16px; font-weight: 600; color: var(--amms-text-main); }
.table-subtitle { margin: 4px 0 0; font-size: 12px; color: var(--amms-text-secondary); }
.table-tools { display: flex; align-items: center; gap: 10px; }
.tenant-select { width: 320px; }
.company-names { display: flex; flex-direction: column; gap: 2px; }
.company-name { color: var(--amms-text-main); font-size: 13px; }
.company-name-en { color: var(--amms-text-secondary); font-size: 12px; }
.company-actions { display: flex; align-items: center; gap: 4px; }
.full { width: 100%; }
</style>
