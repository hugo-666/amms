<template>
  <div
    v-if="visible"
    class="tag-bar"
    :class="[`tab-style-${prefs.tabStyle}`, { 'tag-sticky': prefs.tabScroll }]"
  >
    <button
      v-if="hasOverflow"
      type="button"
      class="tag-scroll-btn"
      :disabled="!canScrollLeft"
      :title="t('tab.scrollLeft')"
      :aria-label="t('tab.scrollLeft')"
      @click="scrollTabs(-1)"
    >
      <el-icon><ChevronsLeft /></el-icon>
    </button>
    <div
      ref="tagListRef"
      class="tag-list"
      @scroll="updateScrollState"
      @wheel="onTagWheel"
    >
      <div
        v-for="(tab, index) in displayTabs"
        :key="tab.path"
        class="tag-item"
        :class="{ active: tab.path === activePath, pinned: tab.pinned }"
        :data-path="tab.path"
        :draggable="prefs.tabDragSort"
        @click="openTab(tab)"
        @mousedown.middle.prevent="onTabMiddleClick(tab)"
        @dragstart="onTabDragStart(index)"
        @dragover.prevent="onTabDragOver(index)"
        @drop.prevent="onTabDrop"
        @dragend="onTabDragEnd"
      >
        <el-icon v-if="prefs.tabIcon" class="tag-icon"><component :is="iconOf(tab)" /></el-icon>
        <span>{{ t(tab.title) }}</span>
        <el-icon v-if="!tab.pinned" class="tag-close" @click.stop="closeTab(tab)">
          <X />
        </el-icon>
      </div>
    </div>
    <button
      v-if="hasOverflow"
      type="button"
      class="tag-scroll-btn"
      :disabled="!canScrollRight"
      :title="t('tab.scrollRight')"
      :aria-label="t('tab.scrollRight')"
      @click="scrollTabs(1)"
    >
      <el-icon><ChevronsRight /></el-icon>
    </button>
    <div class="tag-actions">
      <el-dropdown v-if="prefs.tabMore" trigger="click" @command="onTabCommand">
        <el-icon class="tag-action" :title="t('app.tagOptions')"><LayoutGrid /></el-icon>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="close" :icon="X" :disabled="!activeTab || activeTab.pinned">{{ t('tab.close') }}</el-dropdown-item>
            <el-dropdown-item command="pin" :icon="activeTab?.pinned ? LockOpen : Lock">
              {{ activeTab?.pinned ? t('tab.unpin') : t('tab.pin') }}
            </el-dropdown-item>
            <el-dropdown-item command="maximize" :icon="maximized ? Minimize2 : Maximize2">{{ maximized ? t('tab.restore') : t('tab.maximize') }}</el-dropdown-item>
            <el-dropdown-item command="reload" :icon="RotateCw">{{ t('tab.reload') }}</el-dropdown-item>
            <el-dropdown-item command="newWindow" :icon="ExternalLink">{{ t('tab.newWindow') }}</el-dropdown-item>
            <el-dropdown-item command="closeLeft" :icon="ArrowLeftToLine" divided :disabled="!hasClosableLeft">{{ t('tab.closeLeft') }}</el-dropdown-item>
            <el-dropdown-item command="closeRight" :icon="ArrowRightToLine" :disabled="!hasClosableRight">{{ t('tab.closeRight') }}</el-dropdown-item>
            <el-dropdown-item command="closeOther" :icon="ListX" divided :disabled="!hasClosableOther">{{ t('tab.closeOther') }}</el-dropdown-item>
            <el-dropdown-item command="closeAll" :icon="Trash2" :disabled="!hasClosableAny">{{ t('tab.closeAll') }}</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <el-icon class="tag-action" :title="t('app.tagRefresh')" @click="emit('reload')"><RotateCw /></el-icon>
      <el-icon
        v-if="prefs.tabMaximize"
        class="tag-action"
        :title="maximized ? t('app.tagRestore') : t('app.tagMaximize')"
        @click="emit('toggle-maximize')"
      >
        <Minimize2 v-if="maximized" />
        <Maximize2 v-else />
      </el-icon>
      <!-- Widgets placed in the tab bar (configured in personal settings) -->
      <HeaderWidgets placement="tabBar" @action="emit('action', $event)" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  LayoutGrid,
  ListX,
  Lock,
  LockOpen,
  Maximize2,
  Minimize2,
  RotateCw,
  Trash2,
  X,
} from 'lucide-vue-next'
import HeaderWidgets from './header/HeaderWidgets.vue'
import {
  closeAllTabs,
  closeLeftTabs,
  closeOtherTabs,
  closeRightTabs,
  removeTab,
  togglePin,
  type TabItem,
} from './utils/tab-utils'
import { reorderTabs } from './utils/tab-prefs'
import { findMenuIcon } from './utils/menu-data'
import { usePreferencesStore } from '@/stores/preferences'

const props = defineProps<{
  tabs: TabItem[]
  activePath: string
  maximized: boolean
  visible: boolean
}>()

const emit = defineEmits<{
  'update:tabs': [tabs: TabItem[]]
  reload: []
  'toggle-maximize': []
  /** Actions of widgets hosted in the tab bar scroll up to the layout */
  action: [key: string]
}>()

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const prefsStore = usePreferencesStore()
const prefs = prefsStore.prefs

const setTabs = (tabs: TabItem[]) => emit('update:tabs', tabs)

const iconOf = (tab: TabItem) =>
  findMenuIcon(tab.path) ?? (tab.pinned ? 'House' : 'LayoutDashboard')

const openTab = (tab: TabItem) => {
  if (tab.path !== props.activePath) router.push(tab.path)
}

const closeTab = (tab: TabItem) => {
  const result = removeTab(props.tabs, tab.path, props.activePath)
  setTabs(result.tabs)
  if (result.navigateTo) router.push(result.navigateTo)
}

const onTabMiddleClick = (tab: TabItem) => {
  if (!prefs.tabMiddleClose) return
  closeTab(tab)
}

// Preview locally while dragging so parent state and persistence are written once on drop.
const dragStartIndex = ref(-1)
const previewTabs = ref<TabItem[] | null>(null)
const displayTabs = computed(() => previewTabs.value ?? props.tabs)

// Horizontal tab scrolling with arrow buttons, wheel, and active-tab visibility.
const tagListRef = ref<HTMLElement | null>(null)
const hasOverflow = ref(false)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)
let resizeObserver: ResizeObserver | null = null

const updateScrollState = () => {
  const el = tagListRef.value
  if (!el) {
    hasOverflow.value = false
    canScrollLeft.value = false
    canScrollRight.value = false
    return
  }
  hasOverflow.value = el.scrollWidth > el.clientWidth + 1
  canScrollLeft.value = el.scrollLeft > 1
  canScrollRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
}

// Showing the arrow buttons narrows the tab viewport, so refresh scroll state once they mount.
watch(hasOverflow, () => {
  nextTick(updateScrollState)
})

const scrollTabs = (direction: -1 | 1) => {
  const el = tagListRef.value
  if (!el) return
  const step = Math.max(220, el.clientWidth * 0.7)
  el.scrollBy({ left: direction * step, behavior: 'smooth' })
}

const onTagWheel = (event: WheelEvent) => {
  const el = tagListRef.value
  if (!el || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
  if (el.scrollWidth <= el.clientWidth) return
  event.preventDefault()
  el.scrollLeft += event.deltaY
}

const scrollActiveIntoView = () => {
  const el = tagListRef.value
  if (!el) return
  const activeEl = Array.from(el.children).find(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.dataset.path === props.activePath
  )
  if (!activeEl) return
  const left = activeEl.offsetLeft - el.offsetLeft
  const right = left + activeEl.offsetWidth
  if (left < el.scrollLeft) {
    el.scrollLeft = Math.max(0, left - 8)
  } else if (right > el.scrollLeft + el.clientWidth) {
    el.scrollLeft = right - el.clientWidth + 8
  }
}

watch(
  () => props.activePath,
  () => {
    nextTick(() => {
      scrollActiveIntoView()
      updateScrollState()
    })
  },
  { immediate: true }
)

watch(
  displayTabs,
  () => {
    nextTick(() => {
      scrollActiveIntoView()
      updateScrollState()
    })
  },
  { deep: true }
)

onMounted(() => {
  updateScrollState()
  if (typeof ResizeObserver !== 'undefined' && tagListRef.value) {
    resizeObserver = new ResizeObserver(() => {
      scrollActiveIntoView()
      updateScrollState()
    })
    resizeObserver.observe(tagListRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})

const onTabDragStart = (index: number) => {
  dragStartIndex.value = index
}
const onTabDragOver = (index: number) => {
  if (dragStartIndex.value < 0 || dragStartIndex.value === index) return
  const next = reorderTabs(props.tabs, dragStartIndex.value, index)
  const current = previewTabs.value
  if (!current || next.some((tab, i) => tab.path !== current[i]?.path)) {
    previewTabs.value = next
  }
}
const onTabDrop = () => {
  if (dragStartIndex.value >= 0 && previewTabs.value) {
    setTabs(previewTabs.value)
  }
  dragStartIndex.value = -1
  previewTabs.value = null
}
const onTabDragEnd = () => {
  dragStartIndex.value = -1
  previewTabs.value = null
}

const activeTab = computed(() => props.tabs.find((item) => item.path === props.activePath) ?? null)
const activeIndex = computed(() => props.tabs.findIndex((item) => item.path === props.activePath))
const closable = (tab: TabItem) => !tab.pinned
const hasClosableLeft = computed(() => props.tabs.slice(0, activeIndex.value).some(closable))
const hasClosableRight = computed(() => props.tabs.slice(activeIndex.value + 1).some(closable))
const hasClosableOther = computed(() =>
  props.tabs.some((tab, i) => i !== activeIndex.value && closable(tab))
)
const hasClosableAny = computed(() => props.tabs.some(closable))

const openInNewWindow = () => {
  const url = router.resolve(route.fullPath).href
  window.open(url, '_blank', 'noopener,noreferrer')
}

const onTabCommand = (command: string) => {
  const tab = activeTab.value
  switch (command) {
    case 'close':
      if (tab) closeTab(tab)
      break
    case 'pin':
      if (tab) setTabs(togglePin(props.tabs, tab.path))
      break
    case 'maximize':
      emit('toggle-maximize')
      break
    case 'reload':
      emit('reload')
      break
    case 'newWindow':
      openInNewWindow()
      break
    case 'closeLeft':
      setTabs(closeLeftTabs(props.tabs, props.activePath))
      break
    case 'closeRight':
      setTabs(closeRightTabs(props.tabs, props.activePath))
      break
    case 'closeOther':
      setTabs(closeOtherTabs(props.tabs, props.activePath))
      break
    case 'closeAll': {
      const result = closeAllTabs(props.tabs)
      setTabs(result.tabs)
      if (result.navigateTo) router.push(result.navigateTo)
      break
    }
  }
}
</script>

<style scoped lang="scss">
.tag-bar {
  height: 42px;
  background: var(--amms-header-bg);
  color: var(--amms-header-text);
  border-bottom: 1px solid var(--amms-header-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px 0 0;
  flex-shrink: 0;

  // Stick to the top when the tab bar scrolls with content
  &.tag-sticky {
    position: sticky;
    top: 0;
    z-index: 15;
  }
}

.tag-scroll-btn {
  width: 32px;
  height: 100%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--amms-header-text);
  cursor: pointer;
  transition: color 0.2s, background-color 0.2s;

  &:first-child {
    border-right: 1px solid var(--amms-header-border);
  }

  &:disabled {
    color: var(--amms-header-muted);
    opacity: 0.45;
    cursor: default;
  }

  &:not(:disabled):hover {
    color: var(--amms-header-hover);
    background: var(--amms-tag-hover-fill);
  }

  .el-icon {
    font-size: 15px;
  }
}

.tag-list {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.tag-item {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border-radius: var(--amms-radius);
  font-size: calc(13px * var(--amms-font-scale));
  color: var(--amms-header-muted);
  background: transparent;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s, border-color 0.2s;
  user-select: none;
  white-space: nowrap;

  &:hover {
    color: var(--amms-header-hover);
  }

  &:not(.active):hover {
    background: var(--amms-tag-hover-fill);
  }

  &.active {
    background: var(--amms-tag-active-fill);
    color: var(--amms-header-tag-active-text);

    .tag-icon,
    .tag-close {
      color: var(--amms-header-tag-active-text);
    }
  }

  &.pinned {
    padding-right: 12px;
  }

  .tag-icon {
    font-size: 14px;
  }

  .tag-close {
    font-size: 12px;
    margin-left: 2px;
    color: var(--amms-header-muted);

    &:hover {
      color: #ef4444;
    }
  }
}

// Tab style 1: Google — active tab is a rounded top tab sitting on the bar bottom
.tab-style-google {
  .tag-list {
    align-items: flex-end;
    gap: 2px;
  }

  .tag-item {
    height: 34px;
    border-radius: var(--amms-radius) var(--amms-radius) 0 0;
  }
}

// Tab style 2: Plain — full-height flat rectangular active tab
.tab-style-plain {
  .tag-list {
    align-items: stretch;
    gap: 0;
    height: 100%;
  }

  .tag-item {
    height: 100%;
    padding: 0 16px;
    border-radius: 0;

    .tag-icon {
      font-size: 15px;
    }
  }
}

// Tab style 3: Card — rounded card with subtle border and fill
.tab-style-card {
  .tag-list {
    gap: 6px;
  }

  .tag-item {
    height: 30px;
    border: 1px solid transparent;

    &.active {
      border-color: var(--amms-tag-active-border);
    }
  }
}

// Tab style 4: Light — full-height tint with an accent underline
.tab-style-light {
  .tag-list {
    align-items: stretch;
    gap: 0;
    height: 100%;
  }

  .tag-item {
    height: 100%;
    padding: 0 14px;
    border-radius: 0;
    border-bottom: 2px solid transparent;

    &.active {
      border-bottom-color: var(--amms-primary);
    }
  }
}

.tag-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;

  .tag-action {
    font-size: 16px;
    color: var(--amms-header-text);
    cursor: pointer;
    transition: color 0.2s;

    &:hover {
      color: var(--amms-header-hover);
    }
  }

  // Widget icons hosted in the tab bar match the tag action size
  :deep(.header-action) {
    font-size: 16px;
  }
}
</style>
