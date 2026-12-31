<template>
  <component :is="component" v-if="component" />
  <div v-else class="widget-unknown">{{ t('widget.unknown', { key: widget.key }) }}</div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { resolveWidgetComponent } from './widgets/registry'
import type { WidgetItem } from './widgets/types'

// Resolve standalone components from the registry only.
const { t } = useI18n()
const props = defineProps<{ widget: WidgetItem }>()
const component = computed(() => resolveWidgetComponent(props.widget.key))
</script>

<style scoped lang="scss">
.widget-unknown {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-size: 13px;
  color: #9ca3af;
}
</style>
