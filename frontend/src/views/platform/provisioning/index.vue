<template>
  <div class="platform-page">
    <div class="table-card">
      <div class="table-head">
        <div class="table-heading">
          <h2 class="table-title">{{ t('menu.provisioning') }}</h2>
          <p class="table-subtitle">{{ t('platform.subtitle') }}</p>
        </div>
        <el-button circle :icon="RefreshCw" :title="t('common.action.list')" @click="reload" />
      </div>

      <div class="provisioning-body">
        <div class="selector-row">
          <label class="field-label">{{ t('platform.provisioning.selectTenant') }}</label>
          <el-select v-model="selectedId" :placeholder="t('platform.provisioning.selectTenant')" class="tenant-select" @change="loadStatus">
            <el-option
              v-for="tenant in businessTenants"
              :key="tenant.id"
              :label="`${tenant.code} — ${tenant.name}`"
              :value="tenant.id"
            />
          </el-select>
          <el-tag v-if="status" :type="status.initialized ? 'success' : 'warning'" size="small">
            {{ status.initialized ? t('platform.provisioning.initialized') : t('platform.provisioning.notInitialized') }}
          </el-tag>
        </div>

        <div v-if="status" class="status-grid">
          <div class="status-item">
            <span class="status-label">{{ t('platform.provisioning.menus') }}</span>
            <strong class="status-value">{{ status.menuCount }}</strong>
          </div>
          <div class="status-item">
            <span class="status-label">{{ t('platform.provisioning.pages') }}</span>
            <strong class="status-value">{{ status.pageCount }}</strong>
          </div>
          <div class="status-item">
            <span class="status-label">{{ t('platform.provisioning.roles') }}</span>
            <strong class="status-value">{{ status.roleCount }}</strong>
          </div>
          <div class="status-item">
            <span class="status-label">{{ t('platform.provisioning.adminAccount') }}</span>
            <strong class="status-value">{{ status.adminUsername || '—' }}</strong>
          </div>
        </div>

        <el-form v-if="selectedId != null" label-width="130px" class="init-form">
          <el-form-item :label="t('platform.provisioning.adminUsername')" required>
            <el-input v-model="form.adminUsername" placeholder="admin" />
          </el-form-item>
          <el-form-item :label="t('platform.provisioning.adminPassword')" required>
            <el-input v-model="form.adminPassword" type="password" show-password />
          </el-form-item>
          <el-form-item :label="t('platform.provisioning.adminNickname')" required>
            <el-input v-model="form.adminNickname" />
          </el-form-item>
          <el-form-item>
            <el-button
              v-permission="PERMISSIONS.platformProvisioningExecute"
              type="primary"
              :loading="executing"
              :icon="Rocket"
              @click="execute"
            >
              {{ t('platform.provisioning.execute') }}
            </el-button>
          </el-form-item>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { RefreshCw, Rocket } from 'lucide-vue-next'
import { PERMISSIONS } from '@/config/permissions'
import { platformService } from '@/services/platform-admin'
import type { ProvisioningStatus, TenantItem } from '@/types/platform'

const { t } = useI18n()
const route = useRoute()
const tenants = ref<TenantItem[]>([])
const selectedId = ref<number | null>(null)
const status = ref<ProvisioningStatus | null>(null)
const executing = ref(false)
const form = reactive({ adminUsername: 'admin', adminPassword: '', adminNickname: 'Administrator' })

const businessTenants = computed(() => tenants.value.filter((item) => !item.platform))

async function reload(): Promise<void> {
  try {
    tenants.value = await platformService.tenants()
    const fromQuery = Number(route.query.tenantId)
    const preferred = businessTenants.value.find((item) => item.id === fromQuery)
    if (preferred) selectedId.value = preferred.id
    else if (selectedId.value == null || !businessTenants.value.some((item) => item.id === selectedId.value)) {
      selectedId.value = businessTenants.value[0]?.id ?? null
    }
    await loadStatus()
  } catch {
    ElMessage.error(t('common.requestFailed'))
  }
}

async function loadStatus(): Promise<void> {
  status.value = null
  if (selectedId.value == null) return
  try {
    status.value = await platformService.provisioningStatus(selectedId.value)
  } catch {
    ElMessage.error(t('common.requestFailed'))
  }
}

async function execute(): Promise<void> {
  if (selectedId.value == null) return
  const tenant = businessTenants.value.find((item) => item.id === selectedId.value)
  if (!tenant) return
  try {
    await ElMessageBox.confirm(
      t('platform.provisioning.confirm', { code: tenant.code }),
      t('platform.provisioning.execute'),
      { type: 'warning' },
    )
  } catch {
    return
  }
  executing.value = true
  try {
    const result = await platformService.initialize({
      tenantId: tenant.id,
      adminUsername: form.adminUsername.trim(),
      adminPassword: form.adminPassword,
      adminNickname: form.adminNickname.trim(),
    })
    ElMessage.success(result.adminCreated
      ? t('platform.provisioning.success', {
        code: result.tenantCode,
        menus: result.menusCreated,
        pages: result.pagesCreated,
        roles: result.rolesCreated,
      })
      : t('platform.provisioning.refreshed'))
    await reload()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : t('common.requestFailed'))
  } finally {
    executing.value = false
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
.provisioning-body { padding: 20px; }
.selector-row { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.field-label { font-size: 13px; font-weight: 600; color: var(--amms-text-main); white-space: nowrap; }
.tenant-select { width: 360px; }
.status-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(120px, 1fr));
  gap: 12px;
  margin-bottom: 24px;
}
.status-item {
  padding: 14px 16px;
  border: 1px solid var(--amms-border);
  border-radius: var(--amms-radius-sm);
  background: var(--amms-inset);
}
.status-label { display: block; font-size: 12px; color: var(--amms-text-secondary); }
.status-value { display: block; margin-top: 6px; font-size: 18px; color: var(--amms-text-main); }
.init-form { max-width: 480px; }
</style>
