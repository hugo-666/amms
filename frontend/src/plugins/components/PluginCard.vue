<template>
  <section
    class="plugin-card"
    :class="{ 'is-fullscreen': fullscreen, 'is-flush': flush, 'is-collapsed': isCollapsed }"
  >
    <header class="plugin-card-header">
      <div class="plugin-card-title">
        <slot name="title">{{ title }}</slot>
      </div>
      <div class="plugin-card-actions">
        <slot name="actions" />
        <button
          v-if="collapsible"
          type="button"
          class="card-collapse-btn"
          :title="isCollapsed ? t('plugin.card.expand') : t('plugin.card.collapse')"
          :aria-label="isCollapsed ? t('plugin.card.expand') : t('plugin.card.collapse')"
          @click="toggle"
        >
          <el-icon><ChevronDown v-if="isCollapsed" /><ChevronUp v-else /></el-icon>
        </button>
      </div>
    </header>
    <div v-show="!isCollapsed" class="plugin-card-body" :class="{ 'no-padding': noPadding }">
      <slot />
    </div>
    <footer v-if="$slots.footer && !isCollapsed" class="plugin-card-footer">
      <slot name="footer" />
    </footer>
  </section>
</template>

<script setup lang="ts">
import { useModel } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronDown, ChevronUp } from 'lucide-vue-next'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    title?: string
    /** remove body padding (tables / trees render edge-to-edge) */
    noPadding?: boolean
    /** remove card border/shadow when embedded inside another surface */
    flush?: boolean
    fullscreen?: boolean
    collapsible?: boolean
    collapsed?: boolean
  }>(),
  { title: '', noPadding: false, flush: false, fullscreen: false, collapsible: true, collapsed: undefined },
)

const emit = defineEmits<{ 'update:collapsed': [value: boolean] }>()
const isCollapsed = useModel(props, 'collapsed', { emit, defaultValue: false })
const toggle = () => { isCollapsed.value = !isCollapsed.value }
</script>

<style scoped lang="scss">
.plugin-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-wb-card-border);
  border-radius: var(--amms-radius);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);

  &.is-flush {
    border: 0;
    box-shadow: none;
    border-radius: 0;
  }

  &.is-fullscreen {
    position: fixed;
    inset: 0;
    z-index: 2100;
    border-radius: 0;
    border: 0;
    box-shadow: none;
    background: var(--amms-bg);
  }

  &.is-collapsed {
    .plugin-card-header {
      border-bottom: 0;
    }
  }
}

.plugin-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 48px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--amms-wb-divider);
}

.plugin-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--amms-text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plugin-card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.card-collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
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

.plugin-card-body {
  flex: 1;
  min-width: 0;
  padding: 16px;

  &.no-padding {
    padding: 0;
  }
}

.plugin-card-footer {
  padding: 10px 16px;
  border-top: 1px solid var(--amms-wb-divider);
}
</style>
