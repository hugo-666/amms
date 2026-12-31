<template>
  <div class="empty-widget">
    <el-icon class="empty-icon"><TriangleAlert /></el-icon>
    <div class="empty-text">{{ t('common.noData') }}</div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { TriangleAlert } from 'lucide-vue-next'

const { t } = useI18n()
</script>

<style scoped lang="scss">
.empty-widget {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;

  .empty-icon {
    font-size: 28px;
    color: #d1d5db;
  }

  .empty-text {
    font-size: 13px;
    color: #9ca3af;
  }
}
</style>
