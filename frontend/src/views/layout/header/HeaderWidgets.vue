<template>
  <template v-for="widget in visibleWidgets" :key="widget.key">
    <!-- Standalone panel widgets -->
    <component :is="widget.panel" v-if="widget.panel" />

    <!-- Icon button widgets -->
    <el-tooltip v-else :content="tooltipOf(widget)" placement="bottom">
      <el-icon
        class="header-action"
        role="button"
        :aria-label="tooltipOf(widget)"
        @click="emit('action', widget.key)"
      >
        <component :is="iconOf(widget)" />
      </el-icon>
    </el-tooltip>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore } from '@/stores/preferences'
import { useModulesStore } from '@/stores/modules'
import { HEADER_WIDGETS, type HeaderWidgetDescriptor } from './registry'
import { sortByWidgetOrder, type WidgetPlacement } from '@/config/preferences'

const props = withDefaults(defineProps<{ placement?: 'header' | 'tabBar' }>(), {
  placement: 'header',
})

const emit = defineEmits<{ action: [key: string] }>()
const { t } = useI18n()
const prefsStore = usePreferencesStore()
const modulesStore = useModulesStore()

/** Render widgets assigned to this slot (header or tab bar), honouring module switches. */
const visibleWidgets = computed(() => {
  const slot: WidgetPlacement = props.placement === 'tabBar' ? 'tabBar' : 'top'
  return sortByWidgetOrder(
    HEADER_WIDGETS.filter((widget) => {
      if (prefsStore.widgetPlacement(widget.key) !== slot) return false
      if (widget.module && !modulesStore.enabled(widget.module)) return false
      return true
    }),
    prefsStore.prefs.widgetOrder
  )
})

const iconOf = (widget: HeaderWidgetDescriptor) =>
  widget.dynamicIcon
    ? prefsStore.isDark
      ? widget.dynamicIcon.dark
      : widget.dynamicIcon.light
    : widget.icon

const tooltipOf = (widget: HeaderWidgetDescriptor) => {
  if (widget.key === 'theme') {
    return prefsStore.isDark ? t('app.themeToLight') : t('app.themeToDark')
  }
  return t(`app.${widget.key}`)
}
</script>

<style scoped lang="scss">
// Styled here (not in layout/index.vue) because this component renders a fragment,
// so parent scoped styles cannot reach these buttons.
.header-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--amms-header-text);
  cursor: pointer;
  transition: color 0.2s;

  &:hover {
    color: var(--amms-header-hover);
  }
}
</style>
