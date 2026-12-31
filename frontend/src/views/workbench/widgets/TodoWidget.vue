<template>
  <div class="todo-widget">
    <div class="todo-item">
      <el-badge is-dot type="primary" />
      <span class="todo-text">{{ t('widget.todo.sample') }}</span>
      <span class="todo-time">12-22 12:53</span>
    </div>
    <div class="empty-text">{{ t('widget.todo.empty') }}</div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<style scoped lang="scss">
.todo-widget {
  .todo-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 0;
    border-bottom: 1px solid var(--amms-wb-divider);
  }

  .todo-text {
    flex: 1;
    font-size: 13px;
    color: var(--amms-primary);
  }

  .todo-time,
  .empty-text {
    font-size: 12px;
    color: #9ca3af;
  }
}
</style>
