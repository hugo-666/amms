<template>
  <div class="page-renderer">
    <div v-for="(item, index) in items" :key="`${item.key}-${index}`" class="page-renderer-item">
      <PluginRenderer :plugin-key="normalizeKey(item.key)" :plugin-props="item.rules" />
    </div>
    <el-empty v-if="!items.length" :description="t('plugin.pageEmpty')" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PluginRenderer from './PluginRenderer.vue'
import { listPlugins } from './registry'
import type { PluginKey } from './types'
import type { PageLayout } from '@/types/page-config'

const props = defineProps<{ layout: PageLayout }>()
const { t } = useI18n()

const items = computed(() => (Array.isArray(props.layout?.items) ? props.layout.items : []))
const validKeys = new Set<string>(listPlugins().map((plugin) => plugin.key))

function normalizeKey(key: string): PluginKey {
  return (validKeys.has(key) ? key : 'table') as PluginKey
}
</script>

<style scoped lang="scss">
.page-renderer {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-renderer-item {
  width: 100%;
}
</style>
