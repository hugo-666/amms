<template>
  <div class="platform-page">
    <div class="table-card">
      <div class="table-head">
        <div class="table-heading">
          <h2 class="table-title">{{ t('menu.tenant') }}</h2>
          <p class="table-subtitle">{{ t('platform.subtitle') }}</p>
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
        <el-table-column :label="t('platform.tenant.code')" min-width="180">
          <template #default="{ row }">
            <div class="tenant-code-cell">
              <span class="tenant-code">{{ row.code }}</span>
              <el-tag v-if="row.platform" size="small" type="info">
                {{ t('platform.tenant.platformBadge') }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="name" :label="t('platform.tenant.name')" min-width="240" />
        <el-table-column :label="t('platform.tenant.status')" width="120">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? t('platform.tenant.enabled') : t('platform.tenant.disabled') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="t('platform.tenant.users')" width="100" align="right">
          <template #default="{ row }">{{ row.userCount }}</template>
        </el-table-column>
        <el-table-column :label="t('platform.tenant.createdAt')" width="180">
          <template #default="{ row }">{{ row.createdAt || '—' }}</template>
        </el-table-column>
        <el-table-column :label="t('role.actions')" width="220" fixed="right">
          <template #default="{ row }">
            <div class="tenant-actions">
              <el-button
                v-permission="PERMISSIONS.platformProvisioningManage"
                text
                type="primary"
                size="small"
                :disabled="row.platform"
                @click="goProvisioning(row)"
              >
                {{ t('menu.provisioning') }}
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
      width="460px"
      destroy-on-close
    >
      <el-form label-width="110px">
        <el-form-item :label="t('platform.tenant.code')" required>
          <el-input v-model="form.code" :disabled="!!editing" placeholder="e.g. airline-alpha" />
        </el-form-item>
        <el-form-item :label="t('platform.tenant.name')" required>
          <el-input v-model="form.name" />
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
        <el-button type="primary" :loading="saving" @click="submit">{{ t('common.action.create') }}</el-button>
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
import type { TenantItem } from '@/types/platform'

const { t } = useI18n()
const router = useRouter()
const tenants = ref<TenantItem[]>([])
const loading = ref(false)
const saving = ref(false)
const keyword = ref('')
const dialogOpen = ref(false)
const editing = ref<TenantItem | null>(null)
const form = reactive({ code: '', name: '', status: 1 })

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return tenants.value
  return tenants.value.filter((item) =>
    item.code.toLowerCase().includes(q) || item.name.toLowerCase().includes(q))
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
  Object.assign(form, { code: '', name: '', status: 1 })
  dialogOpen.value = true
}

function openEdit(row: TenantItem): void {
  editing.value = row
  Object.assign(form, { code: row.code, name: row.name, status: row.status })
  dialogOpen.value = true
}

async function submit(): Promise<void> {
  if (!form.code.trim() || !form.name.trim()) return
  saving.value = true
  try {
    if (editing.value) {
      await platformService.updateTenant(editing.value.id, { name: form.name, status: form.status })
    } else {
      await platformService.createTenant({ code: form.code, name: form.name, status: form.status })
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

function goProvisioning(row: TenantItem): void {
  void router.push({ path: '/platform/provisioning', query: { tenantId: String(row.id) } })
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
.tenant-actions { display: flex; align-items: center; gap: 4px; }
</style>
