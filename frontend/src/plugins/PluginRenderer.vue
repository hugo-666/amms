<template>
  <component :is="plugin.component" v-if="plugin" v-bind="mergedProps" />
  <div v-else class="plugin-unknown">{{ t('plugin.unknown', { key: pluginKey }) }}</div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { getPlugin } from './registry'
import type { PluginKey } from './types'

const { t } = useI18n()
const props = defineProps<{
  pluginKey: PluginKey
  pluginProps?: Record<string, unknown>
}>()

const plugin = computed(() => getPlugin(props.pluginKey))
const mergedProps = computed(() => ({
  ...(plugin.value?.defaultProps ?? {}),
  ...(props.pluginProps ?? {}),
}))
</script>

<style scoped lang="scss">
.plugin-unknown {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 120px;
  font-size: 13px;
  color: var(--amms-text-muted);
  border: 1px dashed var(--amms-border);
  border-radius: var(--amms-radius);
}
</style>
