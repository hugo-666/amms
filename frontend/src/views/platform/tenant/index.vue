<template>
  <div class="platform-page">
    <div class="table-card">
      <div class="table-head">
        <div class="table-heading">
          <h2 class="table-title">{{ t('menu.tenant') }}</h2>
          <p class="table-subtitle">{{ t('platform.subtitle') }} · {{ t('platform.tenant.sharedIsolation') }}</p>
        </div>
        <div class="table-tools">
          <el-input
            v-model="keyword"
            :placeholder="t('platform.tenant.search')"
            clearable
            class="search-input"
          />
          <el-button
            v-permission="PERMISSIONS.platformTenantCreate"
            type="primary"
            :icon="Plus"
            @click="openCreate"
          >
            {{ t('platform.tenant.create') }}
          </el-button>
          <el-button circle :icon="RefreshCw" :title="t('common.action.list')" @click="reload" />
        </div>
      </div>

      <el-table v-loading="loading" :data="filtered" class="platform-table" row-key="id">
        <el-table-column :label="t('platform.tenant.code')" min-width="170">
          <template #default="{ row }">
            <div class="tenant-code-cell">
              <span class="tenant-code">{{ row.code }}</span>
              <el-tag v-if="row.platform" size="small" type="info">
                {{ t('platform.tenant.platformBadge') }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="t('platform.tenant.name')" min-width="240">
          <template #default="{ row }">
            <div class="tenant-names">
              <span class="tenant-name">{{ row.name }}</span>
              <span v-if="row.nameEn" class="tenant-name-en">{{ row.nameEn }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="t('platform.tenant.license')" min-width="220">
          <template #default="{ row }">
            <div class="license-cell">
              <el-tag :type="licenseTagType(row.licenseStatus)" size="small">
                {{ t(`platform.licenseStatus.${row.licenseStatus || 'unlimited'}`) }}
              </el-tag>
              <span class="license-range">{{ row.licenseStart || '—' }} ~ {{ row.licenseEnd || '∞' }}</span>
              <span v-if="row.daysRemaining != null && row.daysRemaining >= 0" class="license-days">
                {{ t('platform.tenant.daysLeft', { days: row.daysRemaining }) }}
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="t('platform.tenant.status')" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? t('platform.tenant.enabled') : t('platform.tenant.disabled') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="t('platform.tenant.users')" width="80" align="right">
          <template #default="{ row }">{{ row.userCount }}</template>
        </el-table-column>
        <el-table-column :label="t('platform.tenant.createdAt')" width="130">
          <template #default="{ row }">{{ row.createdAt ? row.createdAt.slice(0, 10) : '—' }}</template>
        </el-table-column>
        <el-table-column :label="t('role.actions')" width="360" fixed="right">
          <template #default="{ row }">
            <div class="tenant-actions">
              <el-button
                v-permission="PERMISSIONS.platformProvisioningManage"
                text
                type="primary"
                size="small"
                :disabled="row.platform"
                @click="go('/platform/provisioning', row)"
              >
                {{ t('menu.provisioning') }}
              </el-button>
              <el-button
                v-permission="PERMISSIONS.platformLicenseList"
                text
                type="primary"
                size="small"
                :disabled="row.platform"
                @click="go('/platform/license', row)"
              >
                {{ t('platform.tenant.licenses') }}
              </el-button>
              <el-button
                v-permission="PERMISSIONS.platformCompanyList"
                text
                type="primary"
                size="small"
                :disabled="row.platform"
                @click="go('/platform/company', row)"
              >
                {{ t('platform.tenant.companies') }}
              </el-button>
              <el-button
                v-permission="PERMISSIONS.platformTenantUpdate"
                text
                type="primary"
                size="small"
                :disabled="row.platform"
                @click="openEdit(row)"
              >
                {{ t('common.action.update') }}
              </el-button>
              <el-button
                v-permission="PERMISSIONS.platformTenantDelete"
                text
                type="danger"
                size="small"
                :disabled="row.platform"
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
      :title="editing ? t('platform.tenant.edit') : t('platform.tenant.create')"
      width="540px"
      destroy-on-close
    >
      <el-form label-width="130px">
        <el-form-item :label="t('platform.tenant.code')" required>
          <el-input v-model="form.code" :disabled="!!editing" placeholder="e.g. airline-alpha" />
        </el-form-item>
        <el-form-item :label="t('platform.tenant.name')" required>
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item :label="t('platform.tenant.nameEn')">
          <el-input v-model="form.nameEn" />
        </el-form-item>
        <el-form-item :label="t('platform.tenant.license')">
          <div class="date-range">
            <el-date-picker
              v-model="form.licenseStart"
              type="date"
              value-format="YYYY-MM-DD"
              :placeholder="t('platform.tenant.licenseStart')"
            />
            <span>~</span>
            <el-date-picker
              v-model="form.licenseEnd"
              type="date"
              value-format="YYYY-MM-DD"
              :placeholder="t('platform.license.noExpiry')"
              clearable
            />
          </div>
        </el-form-item>
        <el-form-item :label="t('platform.tenant.isolation')">
          <span class="isolation-text">{{ t('platform.tenant.sharedIsolation') }}</span>
        </el-form-item>
        <el-form-item :label="t('platform.tenant.status')">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">{{ t('platform.tenant.enabled') }}</el-radio>
            <el-radio :value="0">{{ t('platform.tenant.disabled') }}</el-radio>
          </el-radio-group>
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
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, RefreshCw } from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { platformService } from '@/services/platform-admin'
import type { LicenseStatus, TenantItem } from '@/types/platform'

const { t } = useI18n()
const router = useRouter()
const tenants = ref<TenantItem[]>([])
const loading = ref(false)
const saving = ref(false)
const keyword = ref('')
const dialogOpen = ref(false)
const editing = ref<TenantItem | null>(null)
const form = reactive({
  code: '', name: '', nameEn: '',
  licenseStart: '' as string | null, licenseEnd: '' as string | null, status: 1,
})

const licenseTagType = (status?: LicenseStatus) =>
  status === 'expired' ? 'danger' : status === 'expiring' ? 'warning'
    : status === 'inactive' ? 'info' : 'success'

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return tenants.value
  return tenants.value.filter((item) =>
    item.code.toLowerCase().includes(q)
    || item.name.toLowerCase().includes(q)
    || (item.nameEn ?? '').toLowerCase().includes(q))
})

async function reload(): Promise<void> {
  loading.value = true
  try {
    tenants.value = await platformService.tenants()
  } catch {
    ElMessage.error(t('common.requestFailed'))
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  editing.value = null
  Object.assign(form, {
    code: '', name: '', nameEn: '', licenseStart: '', licenseEnd: '', status: 1,
  })
  dialogOpen.value = true
}

function openEdit(row: TenantItem): void {
  editing.value = row
  Object.assign(form, {
    code: row.code, name: row.name, nameEn: row.nameEn ?? '',
    licenseStart: row.licenseStart ?? '', licenseEnd: row.licenseEnd ?? '', status: row.status,
  })
  dialogOpen.value = true
}

async function submit(): Promise<void> {
  if (!form.code.trim() || !form.name.trim()) return
  if (form.licenseStart && form.licenseEnd && form.licenseEnd < form.licenseStart) {
    ElMessage.warning(t('platform.tenant.license'))
    return
  }
  saving.value = true
  try {
    const payload = {
      name: form.name.trim(),
      nameEn: form.nameEn.trim() || null,
      licenseStart: form.licenseStart || null,
      licenseEnd: form.licenseEnd || null,
      status: form.status,
    }
    if (editing.value) {
      await platformService.updateTenant(editing.value.id, payload)
    } else {
      await platformService.createTenant({ code: form.code.trim(), ...payload })
    }
    ElMessage.success(t('platform.tenant.saved'))
    dialogOpen.value = false
    await reload()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('common.requestFailed'))
  } finally {
    saving.value = false
  }
}

async function remove(row: TenantItem): Promise<void> {
  try {
    await ElMessageBox.confirm(t('platform.tenant.deleteConfirm', { code: row.code }), t('common.action.delete'), {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await platformService.deleteTenant(row.id)
    ElMessage.success(t('platform.tenant.deleted'))
    await reload()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('common.requestFailed'))
  }
}

function go(path: string, row: TenantItem): void {
  void router.push({ path, query: { tenantId: String(row.id) } })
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
.search-input { width: 220px; }
.tenant-code-cell { display: flex; align-items: center; gap: 8px; }
.tenant-code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; }
.tenant-names { display: flex; flex-direction: column; gap: 2px; }
.tenant-name { color: var(--amms-text-main); font-size: 13px; }
.tenant-name-en { color: var(--amms-text-secondary); font-size: 12px; }
.license-cell { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
.license-range { font-size: 12px; color: var(--amms-text-secondary); }
.license-days { font-size: 11px; color: var(--amms-text-secondary); }
.isolation-text { font-size: 12px; color: var(--amms-text-secondary); }
.tenant-actions { display: flex; align-items: center; gap: 2px; flex-wrap: wrap; }
.date-range { display: flex; align-items: center; gap: 8px; width: 100%; }
.date-range :deep(.el-date-editor) { flex: 1; }
</style>
