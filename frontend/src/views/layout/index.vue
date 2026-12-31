<template>
  <div
    class="dashboard-layout"
    :class="[
      `layout-${prefs.layoutMode}`,
      { maximized: isMaximized, 'nav-plain': prefs.navStyle === 'plain' },
    ]"
  >
    <!-- Sidebar -->
    <SidebarPanel v-if="showSidebarArea" :hidden="isHidden" />

    <!-- Main area -->
    <div class="main-area">
      <!-- Header -->
      <header v-show="showHeader" class="top-header">
        <div class="header-left">
          <el-icon
            v-if="showSidebarArea"
            class="collapse-icon"
            role="button"
            tabindex="0"
            :aria-label="sidebarCycle.label"
            :title="sidebarCycle.label"
            @click="cycleSidebar"
            @keydown.enter="cycleSidebar"
          >
            <component :is="sidebarCycle.icon" />
          </el-icon>

          <div v-if="!showSidebarArea" class="header-brand">
            <img class="brand-icon" :src="brandLogo" alt="" />
            <span class="brand-text">AMMS Admin</span>
          </div>

          <el-breadcrumb
            v-if="showBreadcrumb"
            separator="/"
            :class="`breadcrumb-style-${prefs.breadcrumbStyle}`"
          >
            <el-breadcrumb-item v-for="(item, index) in breadcrumbItems" :key="index">
              <el-icon v-if="prefs.breadcrumbIcon && item.icon" class="breadcrumb-icon">
                <component :is="item.icon" />
              </el-icon>
              {{ item.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <HorizontalNavMenu
          v-if="showHorizontalMenu"
          :active-menu="activeMenu"
          text-color="var(--amms-text-secondary)"
          active-text-color="var(--amms-primary)"
          class="header-menu"
        />

        <div class="header-right">
          <!-- Widgets are dynamically loaded from the registry + personal settings -->
          <HeaderWidgets placement="header" @action="onHeaderAction" />

          <UserMenu
            :username="userStore.username || 'Admin'"
            :avatar-text="avatarText"
            email="admin@amms.local"
            @logout="logout"
            @preferences="openUserSettings"
          />
        </div>
      </header>

      <!-- Tab bar -->
      <TabBar
        v-model:tabs="tabs"
        :active-path="route.path"
        :maximized="isMaximized"
        :visible="prefs.showTabs"
        @reload="reloadPage"
        @toggle-maximize="toggleMaximize"
        @action="onHeaderAction"
      />

      <!-- Content -->
      <main class="dashboard-content">
        <router-view :key="routerViewKey" />
        <div v-if="prefs.pageLoading && routeLoading" class="page-loading-mask">
          <el-icon class="is-loading page-loading-icon"><LoaderCircle /></el-icon>
        </div>
      </main>
    </div>

    <!-- Watermark (visibility controlled by html.amms-watermark) -->
    <div class="app-watermark" aria-hidden="true">
      <span v-for="n in 12" :key="n">{{ watermarkText }}</span>
    </div>

    <!-- Route transition progress bar -->
    <div v-if="prefs.progressBar && progressActive" class="route-progress" />

    <!-- Command search panel: mounted on first open only, its chunk is never part of the layout bundle -->
    <CommandSearch v-if="commandSearchOpened" v-model:visible="commandSearchVisible" />

    <!-- Preferences drawer: mounted on first open only, tabs load on demand -->
    <PreferencesDrawer v-if="preferencesOpened" v-model:visible="preferencesVisible" />

  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import {
  LoaderCircle,
  PanelLeftClose,
  PanelLeftDashed,
  PanelLeftOpen,
} from 'lucide-vue-next'
import HeaderWidgets from './header/HeaderWidgets.vue'
import HorizontalNavMenu from './HorizontalNavMenu.vue'
import SidebarPanel from './SidebarPanel.vue'
import TabBar from './TabBar.vue'
import UserMenu from './UserMenu.vue'

// Overlay panels are split into their own chunks and requested only when first opened.
const CommandSearch = defineAsyncComponent(() => import('./CommandSearch.vue'))
const PreferencesDrawer = defineAsyncComponent(() => import('./PreferencesDrawer.vue'))
import { useUserStore } from '@/stores/user'
import { usePreferencesStore } from '@/stores/preferences'
import { useModulesStore } from '@/stores/modules'
import { collectMenuPaths, findMenuTrail } from './utils/menu-data'
import { useVisibleMenuNodes } from '@/composables/use-visible-menu'
import { createInitialTabs, addTab, type TabItem } from './utils/tab-utils'
import {
  parseSavedHistory,
  parseSavedTabs,
  recordVisit,
  trimTabs,
  type VisitedPage,
} from './utils/tab-prefs'
import {
  nextSidebarDisplay,
  resolveSidebarDisplay,
  showBreadcrumbForMode,
  showHorizontalMenu as shouldShowHorizontalMenu,
  showSidebarForMode,
} from '@/config/preferences'
import { SETTING_KEYS, userSettings } from '@/services/settings'
import brandLogo from '@/assets/ac-logo.png'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const userStore = useUserStore()
const prefsStore = usePreferencesStore()
const modulesStore = useModulesStore()
const prefs = prefsStore.prefs
const visibleMenuNodes = useVisibleMenuNodes()

const avatarText = computed(() => (userStore.username || 'A').charAt(0).toUpperCase())
const activeMenu = computed(() => route.path)
const pageTitle = computed(() => t((route.meta.title as string) || 'menu.workbench'))
/** Full breadcrumb chain from the menu tree; falls back to route meta for unlisted routes. */
const breadcrumbItems = computed(() => {
  const trail = findMenuTrail(route.path)
  if (trail.length) {
    return trail.map((node) => ({
      title: node.i18nKey ? t(`menu.${node.i18nKey}`) : node.title,
      icon: node.icon,
    }))
  }
  const parent = route.meta.parent ? t(route.meta.parent as string) : ''
  return [
    ...(parent ? [{ title: parent, icon: 'Layers' }] : []),
    { title: pageTitle.value, icon: 'FileText' },
  ]
})

// Layout visibility
const showHeader = computed(() => prefs.showHeader)
const showSidebarArea = computed(() => showSidebarForMode(prefs.layoutMode))
const showHorizontalMenu = computed(() => shouldShowHorizontalMenu(prefs.layoutMode))
const showBreadcrumb = computed(() => {
  if (!showBreadcrumbForMode(prefs.layoutMode)) return false
  if (!prefs.showBreadcrumb) return false
  if (prefs.breadcrumbHideSingle && breadcrumbItems.value.length <= 1) return false
  return true
})

// Leave a module page immediately if its module gets disabled (e.g. from the settings drawer).
watch(
  () => {
    const moduleKey = route.meta.module as string | undefined
    return moduleKey ? modulesStore.enabled(moduleKey) : true
  },
  (enabled) => {
    if (!enabled) router.replace('/workbench')
  }
)
// Watermark text uses the signed-in account name shown in the user menu.
const watermarkText = computed(() => userStore.username || 'AMMS')

// Dynamic tags: workbench is pinned; visiting a menu adds its tab automatically.
const tabs = ref<TabItem[]>(createInitialTabs())

// Declare the history loader before the immediate watcher to avoid TDZ errors.
const loadHistory = (): VisitedPage[] => parseSavedHistory(userSettings.get(SETTING_KEYS.history))

watch(
  () => route.path,
  (path) => {
    const title = (route.meta.title as string) || 'menu.workbench'
    tabs.value = trimTabs(addTab(tabs.value, path, title), prefs.maxTabs)
    if (prefs.persistTabs) {
      userSettings.set(SETTING_KEYS.tabs, JSON.stringify(tabs.value))
    }
    if (prefs.tabHistory) {
      const history = recordVisit(loadHistory(), path, title)
      userSettings.set(SETTING_KEYS.history, JSON.stringify(history))
    }
  },
  { immediate: true }
)

// Drop tabs of pages that belong to a disabled module.
const visibleMenuPaths = computed(() => new Set(collectMenuPaths(visibleMenuNodes.value)))
watch(
  visibleMenuPaths,
  (paths) => {
    tabs.value = tabs.value.filter((tab) => paths.has(tab.path))
  },
  { immediate: true }
)

const routerViewKey = ref(0)
const isMaximized = ref(false)

// Command search panel
const commandSearchVisible = ref(false)
const commandSearchOpened = ref(false)
const openCommandSearch = () => {
  commandSearchOpened.value = true
  commandSearchVisible.value = true
}

const reloadPage = () => {
  routerViewKey.value += 1
}

const toggleMaximize = () => {
  isMaximized.value = !isMaximized.value
}

const logout = () => {
  userStore.logout()
  router.push('/login')
}

// Light / dark theme switch, driven by the preferences store.
const toggleTheme = () => {
  prefsStore.toggleTheme()
}

// Open the preferences drawer on the right
const preferencesVisible = ref(false)
const preferencesOpened = ref(false)
const openUserSettings = () => {
  preferencesOpened.value = true
  preferencesVisible.value = true
}

/** Dispatch actions emitted by the header widget registry */
const onHeaderAction = (key: string) => {
  switch (key) {
    case 'preferences': openUserSettings(); break
    case 'search': openCommandSearch(); break
    case 'theme': toggleTheme(); break
    case 'logout': logout(); break
  }
}

const isHidden = ref(false)

/** Three-step toggle: expanded -> collapsed -> hidden -> expanded */
const sidebarCycle = computed(() => {
  const state = resolveSidebarDisplay(isHidden.value, prefs.collapseMenu)
  if (state === 'collapsed') return { icon: PanelLeftDashed, label: t('app.hideSidebar') }
  if (state === 'hidden') return { icon: PanelLeftOpen, label: t('app.showSidebar') }
  return { icon: PanelLeftClose, label: t('app.collapseSidebar') }
})

const cycleSidebar = () => {
  const next = nextSidebarDisplay(resolveSidebarDisplay(isHidden.value, prefs.collapseMenu))
  if (next === 'hidden') {
    isHidden.value = true
    return
  }
  if (isHidden.value) {
    // Reveal at collapsed width first so the CSS width transition has a real
    // starting layout; expanding in the same frame as display:none jumps/stutters.
    isHidden.value = false
    prefs.collapseMenu = true
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        prefs.collapseMenu = false
      })
    })
    return
  }
  prefs.collapseMenu = next === 'collapsed'
}

// ── Route transition: progress bar / loading ──
const progressActive = ref(false)
const routeLoading = ref(false)
let progressTimer: ReturnType<typeof setTimeout> | null = null
let loadingTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => route.path,
  () => {
    if (prefs.progressBar) {
      progressActive.value = true
      if (progressTimer) clearTimeout(progressTimer)
      progressTimer = setTimeout(() => {
        progressActive.value = false
      }, 700)
    }
    if (prefs.pageLoading) {
      routeLoading.value = true
      if (loadingTimer) clearTimeout(loadingTimer)
      loadingTimer = setTimeout(() => {
        routeLoading.value = false
      }, 280)
    }
  }
)

onMounted(() => {
  if (prefs.persistTabs) {
    tabs.value = parseSavedTabs(userSettings.get(SETTING_KEYS.tabs), createInitialTabs())
  }
})

onUnmounted(() => {
  if (progressTimer) clearTimeout(progressTimer)
  if (loadingTimer) clearTimeout(loadingTimer)
})
</script>

<style scoped lang="scss">
.dashboard-layout {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--amms-bg);
}

.top-header {
  height: var(--amms-header-height);
  background: var(--amms-header-bg);
  color: var(--amms-header-text);
  border-bottom: 1px solid var(--amms-header-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px;
  flex-shrink: 0;
}

// Horizontal layout: nav items keep their natural content width, overflow goes into "...".
.layout-horizontal .top-header {
  .header-left {
    flex-shrink: 0;

    :deep(.el-breadcrumb) {
      display: none;
    }
  }

  .header-menu {
    order: 2;
    flex: 1;
    min-width: 0;
    margin: 0;
    height: 100%;
  }

  .header-right {
    order: 3;
    flex-shrink: 0;
  }
}

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;

  .collapse-icon {
    font-size: 18px;
    color: var(--amms-header-text);
    cursor: pointer;
    transition: color 0.2s;

    &:hover {
      color: var(--amms-header-hover);
    }
  }

  .header-brand {
    display: flex;
    align-items: center;
    gap: 8px;

    .brand-icon {
      width: 28px;
      height: 28px;
      object-fit: contain;
      flex-shrink: 0;
    }

    .brand-text {
      font-size: calc(15px * var(--amms-font-scale));
      font-weight: 600;
      white-space: nowrap;
    }
  }

  :deep(.el-breadcrumb__item) {
    font-size: calc(13px * var(--amms-font-scale));

    .el-breadcrumb__inner {
      color: var(--amms-header-muted);
    }

    &:last-child .el-breadcrumb__inner {
      color: var(--amms-header-strong);
      font-weight: 500;
    }
  }

  // Breadcrumb style: background (progressive arrow segments, last level in normal black/white)
  :deep(.el-breadcrumb.breadcrumb-style-background) {
    $arrow: 15px;
    $gap: 9px;
    display: inline-flex;
    align-items: center;
    height: 34px;

    .el-breadcrumb__item {
      display: inline-flex;
      align-items: center;
      float: none;
      margin: 0;
      font-size: calc(13px * var(--amms-font-scale));

      // Adjacent segments overlap so the chevron gap stays a uniform ">" band
      &:not(:first-child) {
        margin-left: $gap - $arrow;
      }
    }

    .el-breadcrumb__separator {
      display: none;
    }

    .el-breadcrumb__inner {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      height: 34px;
      padding: 0 ($arrow + 12px);
      background: var(--amms-breadcrumb-seg);
      border-radius: 0;
      color: var(--amms-breadcrumb-seg-text);
      font-size: inherit;
      font-weight: 400;
      line-height: 1;
      white-space: nowrap;
      clip-path: polygon(
        0 0,
        $arrow 50%,
        0 100%,
        calc(100% - $arrow) 100%,
        100% 50%,
        calc(100% - $arrow) 0
      );
    }

    .el-breadcrumb__item:first-child .el-breadcrumb__inner {
      padding-left: 12px;
      border-radius: var(--amms-radius-sm) 0 0 var(--amms-radius-sm);
      clip-path: polygon(
        0 0,
        calc(100% - $arrow) 0,
        100% 50%,
        calc(100% - $arrow) 100%,
        0 100%
      );
    }

    .el-breadcrumb__item:last-child .el-breadcrumb__inner {
      padding-right: 14px;
      border-radius: 0 var(--amms-radius-sm) var(--amms-radius-sm) 0;
      clip-path: polygon(0 0, $arrow 50%, 0 100%, 100% 100%, 100% 0);
      color: var(--amms-breadcrumb-seg-active-text);
      font-weight: 600;
    }

    .el-breadcrumb__item:only-child .el-breadcrumb__inner {
      padding: 0 14px;
      border-radius: var(--amms-radius-sm);
      clip-path: none;
    }
  }

  .breadcrumb-icon {
    margin-right: 4px;
    vertical-align: -2px;
  }
}

.header-menu {
  border-right: none;
  background-color: transparent;

  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    color: var(--amms-header-muted);
  }

  :deep(.el-menu-item.is-active),
  :deep(.el-sub-menu.is-active .el-sub-menu__title) {
    color: var(--amms-header-hover);
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 18px;
}

.dashboard-content {
  position: relative;
  flex: 1;
  padding: 18px;
  overflow-y: auto;
}

.page-loading-icon {
  font-size: 28px;
  color: var(--amms-primary);
}

// Maximized mode: hide sidebar + header, keep the tag bar for tab switching / restore.
.dashboard-layout.maximized {
  :deep(.sidebar),
  .top-header {
    display: none;
  }
}

.app-watermark {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 160px;
  align-content: center;
  justify-items: center;
  opacity: 0.06;

  span {
    font-size: 18px;
    color: var(--amms-text-main);
    transform: rotate(-22deg);
    white-space: nowrap;
  }
}


</style>
