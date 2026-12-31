<template>
  <div class="workbench-page">
    <div class="workbench-body">
      <div class="workbench-canvas">
        <div class="widget-grid">
          <div
            v-for="widget in activeWidgets"
            :key="widget.key"
            class="widget-card"
            :class="[widget.size, { dragging: dragKey === widget.key }]"
            :style="{
              gridColumn: `span ${config.widgetSizes[widget.key]?.span ?? (widget.size === 'large' ? 2 : 1)}`,
              minHeight: `${config.widgetSizes[widget.key]?.minHeight ?? 180}px`,
            }"
            draggable="true"
            @dragstart="onWidgetDragStart($event, widget)"
            @dragend="dragKey = ''"
            @dragover.prevent
            @drop.stop.prevent="onWidgetDrop(widget.key)"
          >
            <div class="widget-header">
              <span class="widget-title">{{ t(widget.name) }}</span>
            </div>
            <div class="widget-content">
              <WidgetContent :widget="widget" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import WidgetContent from './WidgetContent.vue'
import { findWidget } from './widgets/registry'
import type { WidgetItem } from './widgets/types'
import { SETTING_KEYS, userSettings } from '@/services/settings'
import { usePreferencesStore } from '@/stores/preferences'
import { useModulesStore } from '@/stores/modules'
import {
  DENSITY_GAP,
  parseSavedConfig,
  reorderKeys,
  type WorkbenchConfig,
} from './config-utils'

const { t } = useI18n()

const prefsStore = usePreferencesStore()
const modulesStore = useModulesStore()
const prefs = prefsStore.prefs

const dragKey = ref('')

/**
 * Workbench cards are driven entirely by personal settings:
 * cardModules decides which cards are enabled, cardOrder decides their order.
 */
const activeKeys = computed(() => prefs.cardOrder.filter((key) => prefs.cardModules[key]))

const config = reactive<WorkbenchConfig>({
  mode: 'light',
  density: 'normal',
  background: '#ffffff',
  columns: 2,
  widgetSizes: {},
})

const activeWidgets = computed(() => {
  // Disabling the widget library skips rendering cards, so their lazy chunks are never loaded.
  if (!modulesStore.enabled('workbenchCards')) return []
  return activeKeys.value
    .map((key) => findWidget(key))
    .filter(Boolean) as WidgetItem[]
})

const onWidgetDragStart = (e: DragEvent, widget: WidgetItem) => {
  dragKey.value = widget.key
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
  }
}

// Drop a card onto another card to reorder
const onWidgetDrop = (targetKey: string) => {
  const movingKey = dragKey.value
  dragKey.value = ''
  if (!movingKey || movingKey === targetKey) return
  prefs.cardOrder = reorderKeys(prefs.cardOrder, movingKey, targetKey)
}

// Apply the config to real CSS variables and DOM classes in one place
const applyConfig = () => {
  const root = document.documentElement
  // Default white canvas follows the global dark theme; an explicit custom
  // background still wins so workbench theme presets remain effective.
  const isDefaultLightBg = config.background.toLowerCase() === '#ffffff'
  const canvasBg = prefsStore.isDark && config.mode === 'light' && isDefaultLightBg
    ? '#14161a'
    : config.background
  root.style.setProperty('--workbench-bg', canvasBg)
  root.style.setProperty('--workbench-gap', `${DENSITY_GAP[config.density]}px`)
  root.classList.toggle('workbench-dark', config.mode === 'dark')
}

watch(() => config, applyConfig, { deep: true, immediate: true })
watch(() => prefsStore.isDark, applyConfig)

onMounted(() => {
  Object.assign(
    config,
    parseSavedConfig(userSettings.get(SETTING_KEYS.workbenchConfig), config)
  )
})

onUnmounted(() => {
  document.documentElement.classList.remove('workbench-dark')
  document.documentElement.style.removeProperty('--workbench-bg')
  document.documentElement.style.removeProperty('--workbench-gap')
})
</script>

<style scoped lang="scss">
.workbench-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--workbench-bg, var(--amms-bg));
}

.workbench-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.workbench-canvas {
  flex: 1;
  overflow-y: auto;
  padding: 0;
}

.widget-grid {
  display: grid;
  grid-template-columns: repeat(v-bind('config.columns'), 1fr);
  gap: var(--workbench-gap, 16px);
}

.widget-card {
  background: var(--amms-pref-panel);
  border: 1px solid var(--amms-wb-card-border);
  border-radius: var(--amms-radius);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  min-height: 220px;
  position: relative;

  &.small {
    grid-column: span 1;
    min-height: 180px;
  }

  &.medium {
    grid-column: span 1;
    min-height: 260px;
  }

  &.large {
    grid-column: span 2;
    min-height: 300px;
  }

  &.dragging {
    opacity: 0.5;
  }
}

.widget-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--amms-wb-divider);
}

.widget-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--amms-text-main);
}

.widget-content {
  flex: 1;
  padding: 16px;
  overflow: auto;
}

:global(.workbench-dark) {
  .workbench-page {
    background: var(--workbench-bg, #14161a);
  }

  .widget-card {
    background: #1c1e23;
    color: #f4f4f5;
    border-color: #2e3033;
  }

  .widget-title {
    color: #f4f4f5;
  }
}
</style>
