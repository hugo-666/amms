<template>
  <el-menu
    :default-active="activeMenu"
    :mode="mode"
    class="app-menu"
    background-color="transparent"
    :text-color="textColor"
    :active-text-color="activeTextColor"
    :collapse="collapsed"
    :collapse-transition="false"
    :unique-opened="accordion"
    router
  >
    <MenuNodes :nodes="nodes" />
  </el-menu>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { MenuNode } from './utils/menu-data'
import { useVisibleMenuNodes } from '@/composables/use-visible-menu'
import MenuNodes from './MenuNodes.vue'

const props = withDefaults(
  defineProps<{
    /** vertical=sidebar stack, horizontal=header bar */
    mode?: 'vertical' | 'horizontal'
    collapsed?: boolean
    /** Accordion mode: only one submenu open at a time */
    accordion?: boolean
    activeMenu?: string
    /** Override default menu nodes (used for the second column in dual-menu layouts) */
    nodes?: MenuNode[]
    /** Normal text color, defaults to the sidebar menu color */
    textColor?: string
    /** Active item text color, defaults to the sidebar active color */
    activeTextColor?: string
  }>(),
  {
    mode: 'vertical',
    collapsed: false,
    accordion: true,
    activeMenu: '/workbench',
    textColor: 'var(--amms-menu-text)',
    activeTextColor: 'var(--amms-menu-active-text)',
  }
)

const visibleNodes = useVisibleMenuNodes()

const nodes = computed(() => (props.nodes?.length ? props.nodes : visibleNodes.value))
</script>
