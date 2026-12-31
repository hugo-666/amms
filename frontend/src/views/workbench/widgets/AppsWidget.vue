<template>
  <div class="apps-widget">
    <div v-for="app in apps" :key="app.name" class="app-item">
      <div class="app-icon" :style="{ background: app.color }">
        <el-icon><component :is="app.icon" /></el-icon>
      </div>
      <span class="app-name">{{ t(app.name) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const apps = [
  { name: 'widget.apps.todo', icon: 'FileText', color: '#3b82f6' },
  { name: 'widget.apps.report', icon: 'ChartPie', color: '#10b981' },
  { name: 'widget.apps.users', icon: 'User', color: '#f59e0b' },
  { name: 'widget.apps.settings', icon: 'Settings', color: '#8b5cf6' },
]
</script>

<style scoped lang="scss">
.apps-widget {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;

  .app-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .app-icon {
    width: 40px;
    height: 40px;
    border-radius: var(--amms-radius);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
    font-size: 18px;
  }

  .app-name {
    font-size: 12px;
    color: #4b5563;
  }
}
</style>
