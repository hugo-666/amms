<template>
  <div class="placeholder-page">
    <el-result :title="title" :sub-title="t('placeholder.building')">
      <template #icon>
        <el-icon class="placeholder-icon"><Construction /></el-icon>
      </template>
      <template #extra>
        <el-button type="primary" :icon="LayoutDashboard" @click="router.push('/workbench')">
          {{ t('placeholder.backToWorkbench') }}
        </el-button>
      </template>
    </el-result>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Construction, LayoutDashboard } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const title = computed(() => t((route.meta.title as string) || 'placeholder.defaultTitle'))
</script>

<style scoped lang="scss">
.placeholder-page {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--amms-pref-panel);
  border-radius: var(--amms-radius);
}

.placeholder-icon {
  font-size: 64px;
  color: var(--amms-text-secondary);
}
</style>
