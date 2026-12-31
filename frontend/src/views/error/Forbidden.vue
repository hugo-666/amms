<template>
  <div class="forbidden-page">
    <el-result :title="t('error.forbiddenTitle')" :sub-title="t('error.forbiddenDesc')">
      <template #icon>
        <el-icon class="forbidden-icon"><Shield /></el-icon>
      </template>
      <template #extra>
        <el-button type="primary" :icon="LayoutDashboard" @click="router.push('/workbench')">
          {{ t('error.backHome') }}
        </el-button>
      </template>
    </el-result>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { LayoutDashboard, Shield } from 'lucide-vue-next'

const router = useRouter()
const { t } = useI18n()
</script>

<style scoped lang="scss">
.forbidden-page {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--amms-pref-panel);
  border-radius: var(--amms-radius);
}

.forbidden-icon {
  font-size: 64px;
  color: var(--amms-text-secondary);
}
</style>
