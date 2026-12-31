<template>
  <div class="notice-widget">
    <div class="notice-item">
      <el-tag size="small" type="primary">{{ t('widget.notice.systemTag') }}</el-tag>
      <span class="notice-text">{{ t('widget.notice.maintenance') }}</span>
    </div>
    <div class="notice-item">
      <el-tag size="small" type="success">{{ t('widget.notice.noticeTag') }}</el-tag>
      <span class="notice-text">{{ t('widget.notice.release') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<style scoped lang="scss">
.notice-widget {
  .notice-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 0;
    border-bottom: 1px solid var(--amms-wb-divider);
  }

  .notice-text {
    flex: 1;
    font-size: 13px;
    color: #4b5563;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
