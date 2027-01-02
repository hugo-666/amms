<template>
  <div class="platform-page">
    <div class="table-card">
      <div class="table-head">
        <div class="table-heading">
          <h2 class="table-title">{{ t('menu.license') }}</h2>
          <p class="table-subtitle">{{ t('platform.subtitle') }}</p>
        </div>
        <el-button circle :icon="RefreshCw" :title="t('common.action.list')" @click="reload" />
      </div>

      <div class="platform-body">
        <div class="selector-row">
          <label class="field-label">{{ t('platform.license.selectTenant') }}</label>
          <el-select
            v-model="selectedId"
            :placeholder="t('platform.license.selectTenant')"
            class="tenant-select"
            @change="loadLicenses"
          >
            <el-option
              v-for="tenant in businessTenants"
              :key="tenant.id"
              :label="`${tenant.code} — ${tenant.name}`"
              :value="tenant.id"
            />
          </el-select>
          <el-tag v-if="selectedTenant?.licenseEnd" :type="licenseTagType(selectedTenant.licenseStatus)" size="small">
            {{ t(`platform.licenseStatus.${selectedTenant.licenseStatus || 'unlimited'}`) }}
            · {{ selectedTenant.licenseEnd }}
          </el-tag>
        </div>

        <el-table v-loading="loading" :data="licenses" class="platform-table" row-key="moduleId">
          <el-table-column :label="t('platform.license.module')" min-width="240">
            <template #default="{ row }">
              <div class="module-cell">
                <span class="module-name">{{ row.moduleName }}</span>
                <span class="module-code">{{ row.moduleCode }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column :label="t('platform.license.status')" width="140">
            <template #default="{ row }">
              <el-tag :type="licenseTagType(row.licenseStatus)" size="small">
                {{ t(`platform.licenseStatus.${row.licenseStatus}`) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="startsOn" :label="t('platform.license.startsOn')" width="150">
            <template #default="{ row }">{{ row.startsOn || '—' }}</template>
          </el-table-column>
          <el-table-column prop="endsOn" :label="t('platform.license.endsOn')" width="150">
            <template #default="{ row }">{{ row.endsOn || '∞' }}</template>
          </el-table-column>
          <el-table-column :label="t('platform.license.remaining')" width="120" align="right">
            <template #default="{ row }">
              {{ row.daysRemaining != null ? t('platform.tenant.daysLeft', { days: row.daysRemaining }) : '—' }}
            </template>
          </el-table-column>
          <el-table-column :label="t('role.actions')" width="160" fixed="right">
            <template #default="{ row }">
              <el-button
                v-permission="PERMISSIONS.platformLicenseManage"
                text
                type="primary"
                size="small"
                @click="openEdit(row)"
              >
                {{ t('platform.license.edit') }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <el-dialog
      v-model="dialogOpen"
      :title="t('platform.license.edit')"
      width="440px"
      destroy-on-close
    >
      <el-form label-width="120px">
        <el-form-item :label="t('platform.license.module')">
          <span>{{ editing?.moduleName }}</span>
        </el-form-item>
        <el-form-item :label="t('platform.license.startsOn')" required>
          <el-date-picker
            v-model="form.startsOn"
            type="date"
            value-format="YYYY-MM-DD"
            class="date-picker"
          />
        </el-form-item>
        <el-form-item :label="t('platform.license.endsOn')">
          <el-date-picker
            v-model="form.endsOn"
            type="date"
            value-format="YYYY-MM-DD"
            clearable
            :placeholder="t('platform.license.noExpiry')"
            class="date-picker"
          />
        </el-form-item>
        <el-form-item :label="t('platform.license.status')">
          <el-switch v-model="form.active" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogOpen = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" :loading="saving" @click="submit">{{ t('common.action.update') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { RefreshCw } from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { platformService } from '@/services/platform-admin'
import type { LicenseStatus, TenantItem, TenantModuleLicense } from '@/types/platform'

const { t } = useI18n()
const route = useRoute()
const tenants = ref<TenantItem[]>([])
const selectedId = ref<number | null>(null)
const licenses = ref<TenantModuleLicense[]>([])
const loading = ref(false)
const saving = ref(false)
const dialogOpen = ref(false)
const editing = ref<TenantModuleLicense | null>(null)
const form = reactive({ startsOn: '', endsOn: '' as string | null, active: true })

const businessTenants = computed(() => tenants.value.filter((item) => !item.platform))
const selectedTenant = computed(() => businessTenants.value.find((item) => item.id === selectedId.value))

const licenseTagType = (status?: LicenseStatus) =>
  status === 'expired' ? 'danger' : status === 'expiring' ? 'warning'
    : status === 'inactive' ? 'info' : 'success'

async function reload(): Promise<void> {
  try {
    tenants.value = await platformService.tenants()
    const fromQuery = Number(route.query.tenantId)
    const preferred = businessTenants.value.find((item) => item.id === fromQuery)
    if (preferred) selectedId.value = preferred.id
    else if (selectedId.value == null || !businessTenants.value.some((item) => item.id === selectedId.value)) {
      selectedId.value = businessTenants.value[0]?.id ?? null
    }
    await loadLicenses()
  } catch {
    ElMessage.error(t('common.requestFailed'))
  }
}

async function loadLicenses(): Promise<void> {
  licenses.value = []
  if (selectedId.value == null) return
  loading.value = true
  try {
    licenses.value = await platformService.licenses(selectedId.value)
  } catch {
    ElMessage.error(t('common.requestFailed'))
  } finally {
    loading.value = false
  }
}

function openEdit(row: TenantModuleLicense): void {
  editing.value = row
  Object.assign(form, {
    startsOn: row.startsOn || new Date().toISOString().slice(0, 10),
    endsOn: row.endsOn || null,
    active: row.status === 'active',
  })
  dialogOpen.value = true
}

async function submit(): Promise<void> {
  if (!selectedId.value || !editing.value || !form.startsOn) return
  if (form.endsOn && form.endsOn < form.startsOn) {
    ElMessage.warning(t('platform.license.endsOn'))
    return
  }
  saving.value = true
  try {
    await platformService.updateLicense(selectedId.value, editing.value.moduleId, {
      startsOn: form.startsOn,
      endsOn: form.endsOn || null,
      active: form.active,
    })
    ElMessage.success(t('platform.license.saved'))
    dialogOpen.value = false
    await loadLicenses()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('common.requestFailed'))
  } finally {
    saving.value = false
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
.platform-body { padding: 20px; }
.selector-row { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.field-label { font-size: 13px; font-weight: 600; color: var(--amms-text-main); white-space: nowrap; }
.tenant-select { width: 360px; }
.module-cell { display: flex; flex-direction: column; gap: 2px; }
.module-name { color: var(--amms-text-main); font-size: 13px; }
.module-code { color: var(--amms-text-secondary); font-size: 12px; font-family: ui-monospace, Menlo, Consolas, monospace; }
.date-picker { width: 100%; }
</style>
