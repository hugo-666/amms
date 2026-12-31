<template>
  <div ref="wrapEl" class="horizontal-menu-wrap">
    <el-menu
      :default-active="activeMenu"
      mode="horizontal"
      class="horizontal-menu"
      :ellipsis="false"
      background-color="transparent"
      :text-color="textColor"
      :active-text-color="activeTextColor"
      :unique-opened="true"
      menu-trigger="hover"
      :show-timeout="80"
      :hide-timeout="150"
      router
    >
      <HorizontalMenuNodes :nodes="visibleNodes" />

      <el-sub-menu
        v-if="overflowNodes.length"
        index="__overflow__"
        class="menu-more el-sub-menu__hide-arrow"
      >
        <template #title>
          <el-icon><MoreHorizontal /></el-icon>
        </template>
        <HorizontalMenuNodes :nodes="overflowNodes" />
      </el-sub-menu>
    </el-menu>

    <!-- Off-screen measurement row: mirrors the exact item metrics so overflow stays
         accurate across viewport resizes, locale switches and font-scale changes. -->
    <div ref="measureEl" class="horizontal-measure" aria-hidden="true">
      <div
        v-for="node in nodes"
        :key="node.key"
        class="measure-item"
        :class="{ 'has-children': !!node.children?.length }"
      >
        <el-icon><component :is="node.icon" /></el-icon>
        <span>{{ label(node) }}</span>
      </div>
      <div class="measure-item measure-more">
        <el-icon><MoreHorizontal /></el-icon>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { MoreHorizontal } from 'lucide-vue-next'
import HorizontalMenuNodes from './HorizontalMenuNodes.vue'
import type { MenuNode } from './utils/menu-data'
import { useVisibleMenuNodes } from '@/composables/use-visible-menu'

withDefaults(
  defineProps<{
    activeMenu?: string
    textColor?: string
    activeTextColor?: string
  }>(),
  {
    activeMenu: '/workbench',
    textColor: 'var(--amms-text-secondary)',
    activeTextColor: 'var(--amms-primary)',
  }
)

const { t, locale } = useI18n()
const nodes = useVisibleMenuNodes()

/** Prefer the i18n label, falling back to the built-in English title. */
const label = (node: MenuNode) => (node.i18nKey ? t(`menu.${node.i18nKey}`) : node.title)

const wrapEl = ref<HTMLElement | null>(null)
const measureEl = ref<HTMLElement | null>(null)
const itemWidths = ref<number[]>([])
const moreWidth = ref(50)
const availableWidth = ref(0)

const measure = () => {
  const el = measureEl.value
  if (!el) return
  const children = Array.from(el.children) as HTMLElement[]
  if (children.length !== nodes.value.length + 1) return
  moreWidth.value = children[children.length - 1].offsetWidth
  itemWidths.value = children.slice(0, -1).map((child) => child.offsetWidth)
}

/** Items that do not fit in the available width are collected into the "..." submenu. */
const overflowCount = computed(() => {
  const total = nodes.value.length
  const widths = itemWidths.value
  const limit = availableWidth.value
  if (total <= 1 || widths.length !== total || limit <= 0) return 0
  let used = 0
  let visible = 0
  for (let i = 0; i < total; i++) {
    const next = used + widths[i] + (i < total - 1 ? moreWidth.value : 0)
    if (next > limit + 1) break
    used += widths[i]
    visible = i + 1
  }
  return total - visible
})

const visibleNodes = computed(() =>
  nodes.value.slice(0, nodes.value.length - overflowCount.value)
)
const overflowNodes = computed(() =>
  overflowCount.value ? nodes.value.slice(-overflowCount.value) : []
)

let wrapObserver: ResizeObserver | null = null
let measureObserver: ResizeObserver | null = null

onMounted(() => {
  measure()
  if (wrapEl.value) {
    availableWidth.value = wrapEl.value.clientWidth
    wrapObserver = new ResizeObserver((entries) => {
      availableWidth.value = entries[0]?.contentRect.width ?? 0
      measure()
    })
    wrapObserver.observe(wrapEl.value)
  }
  if (measureEl.value) {
    measureObserver = new ResizeObserver(() => measure())
    measureObserver.observe(measureEl.value)
  }
})

watch([nodes, locale], () => nextTick(measure))

onUnmounted(() => {
  wrapObserver?.disconnect()
  measureObserver?.disconnect()
})
</script>

<style scoped lang="scss">
@mixin item-metrics {
  display: flex;
  align-items: center;
  flex: none;
  padding: 0 16px;
  gap: 6px;
  font-size: calc(14px * var(--amms-font-scale));
  white-space: nowrap;
  box-sizing: border-box;
}

.horizontal-menu-wrap {
  flex: 1;
  min-width: 0;
  height: 100%;
}

.horizontal-menu {
  width: 100%;
  height: 100%;
  border-bottom: none;
  background-color: transparent;
  overflow: hidden;

  // Natural content width plus a little breathing room instead of equal-width columns.
  & > :deep(.el-menu-item),
  & > :deep(.el-sub-menu > .el-sub-menu__title) {
    @include item-metrics;
    height: 100%;
  }

  & > :deep(.el-sub-menu > .el-sub-menu__title) {
    padding-right: 34px;
  }

  :deep(.el-menu-item .el-icon),
  :deep(.el-sub-menu__title .el-icon) {
    margin-right: 0;
    font-size: 16px;
  }

  :deep(.el-sub-menu__icon-arrow) {
    right: 12px;
  }

  & > :deep(.el-sub-menu.menu-more > .el-sub-menu__title) {
    padding: 0 16px;

    .el-icon {
      font-size: 20px;
    }
  }
}

.horizontal-measure {
  position: fixed;
  top: -9999px;
  left: 0;
  width: max-content;
  visibility: hidden;
  pointer-events: none;
  z-index: -1;

  .measure-item {
    @include item-metrics;

    &.has-children {
      padding-right: 34px;
    }

    &.measure-more {
      padding: 0 16px;
    }

    .el-icon {
      margin-right: 0;
      font-size: 16px;
    }

    &.measure-more .el-icon {
      font-size: 20px;
    }
  }
}
</style>
