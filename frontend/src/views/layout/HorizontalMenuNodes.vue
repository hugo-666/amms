<template>
  <template v-for="node in nodes" :key="node.key">
    <el-menu-item v-if="!node.children?.length" :index="node.path!">
      <el-icon><component :is="node.icon" /></el-icon>
      <template #title>{{ label(node) }}</template>
    </el-menu-item>

    <el-sub-menu v-else :index="node.key">
      <template #title>
        <el-icon><component :is="node.icon" /></el-icon>
        <span>{{ label(node) }}</span>
      </template>
      <HorizontalMenuNodes :nodes="node.children" />
    </el-sub-menu>
  </template>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { MenuNode } from './utils/menu-data'

defineOptions({ name: 'HorizontalMenuNodes' })

defineProps<{
  nodes: MenuNode[]
}>()

const { t } = useI18n()
const label = (node: MenuNode) => (node.i18nKey ? t(`menu.${node.i18nKey}`) : node.title)
</script>
