<template>
  <section class="builder-card" :class="{ 'is-collapsed': collapsed }">
    <div class="builder-card-head">
      <button
        type="button"
        class="builder-collapse-btn"
        :title="collapsed ? t('plugin.card.expand') : t('plugin.card.collapse')"
        :aria-label="collapsed ? t('plugin.card.expand') : t('plugin.card.collapse')"
        @click="collapsed = !collapsed"
      >
        <el-icon><ChevronDown v-if="collapsed" /><ChevronUp v-else /></el-icon>
      </button>
      <div class="builder-card-heading">
        <h3 class="builder-card-title">{{ title }}</h3>
        <p v-if="description" class="builder-card-desc">{{ description }}</p>
      </div>
      <div class="builder-card-actions">
        <slot name="actions" />
      </div>
    </div>
    <div v-show="!collapsed" class="builder-card-body">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ChevronDown, ChevronUp } from 'lucide-vue-next'

withDefaults(
  defineProps<{ title: string; description?: string }>(),
  { description: '' },
)

const collapsed = defineModel<boolean>('collapsed', { default: false })
const { t } = useI18n()
</script>

<style scoped lang="scss">
.builder-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-wb-card-border);
  border-radius: var(--amms-radius);

  &.is-collapsed {
    gap: 0;
  }
}

.builder-card-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  flex-wrap: wrap;
}

.builder-collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  margin-top: 1px;
  padding: 0;
  border: 1px solid var(--amms-border);
  border-radius: 50%;
  background: transparent;
  color: var(--amms-text-secondary);
  cursor: pointer;
  transition: color 0.18s ease, border-color 0.18s ease;

  &:hover {
    color: var(--amms-primary);
    border-color: var(--amms-primary);
  }
}

.builder-card-heading {
  flex: 1;
  min-width: 220px;
}

.builder-card-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--amms-text-main);
}

.builder-card-desc {
  margin-top: 4px;
  font-size: 12px;
  color: var(--amms-text-secondary);
}

.builder-card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.builder-card-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
</style>
