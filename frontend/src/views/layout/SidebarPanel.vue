<template>
  <aside
    v-show="!hidden"
    class="sidebar"
    :class="{ collapsed: menuCollapsed, resizing: isResizing }"
    :style="{ width: menuCollapsed ? 'var(--amms-sidebar-collapsed-width)' : sidebarWidth + 'px' }"
  >
    <div class="sidebar-logo">
      <img class="brand-icon" :src="brandLogo" alt="" />
      <span v-show="!menuCollapsed" class="brand-text">AMMS Admin</span>
    </div>

    <MenuPanel
      mode="vertical"
      :collapsed="menuCollapsed"
      :accordion="prefs.navAccordion"
      :active-menu="activeMenu"
      class="sidebar-menu"
    />

    <!-- Sidebar widgets in the user's preferred order -->
    <template v-for="item in visibleSidebarWidgets" :key="item.key">
      <div v-if="item.key === 'timezone' && !menuCollapsed" class="time-bar">
        <el-dropdown trigger="click" @command="onTimezoneChange">
          <div class="time-trigger">
            <el-icon class="time-icon"><Monitor /></el-icon>
            <span class="time-label">{{ timeZoneLabel }}</span>
            <span class="time-value">{{ clockText }}</span>
            <el-icon class="time-arrow"><ChevronDown /></el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="zone in TIME_ZONES"
                :key="zone.value"
                :command="zone.value"
              >
                {{ t(`common.timeZoneNames.${zone.value}`) }}
                <el-icon v-if="zone.value === currentTimeZone" style="margin-left: 8px; color: #409eff"><Check /></el-icon>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>

      <div v-else-if="item.key === 'role' && !menuCollapsed" class="sidebar-footer">
        <el-dropdown trigger="click" @command="roleStore.setRole($event as string)">
          <div class="role-trigger">
            <el-icon class="role-icon"><User /></el-icon>
            <span class="role-label">{{ currentRoleLabel }}</span>
            <el-icon class="role-arrow"><ChevronDown /></el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="role in roleStore.switchableRoles"
                :key="role.code"
                :command="role.code"
              >
                {{ role.name }}
                <el-icon v-if="role.code === roleStore.effectiveRole" style="margin-left: 8px; color: #409eff"><Check /></el-icon>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </template>

    <!-- Width drag handle -->
    <div
      v-show="!menuCollapsed && prefs.sidebarDrag"
      class="sidebar-resizer"
      :class="{ active: isResizing }"
      @mousedown="startResize"
    />
  </aside>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Check, ChevronDown, Monitor, User } from 'lucide-vue-next'
import MenuPanel from './MenuPanel.vue'
import { TIME_ZONES, formatZonedDateTime, timeZoneShortLabel } from './utils/time-utils'
import {
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  clampSidebarWidth,
  sortByWidgetOrder,
} from '@/config/preferences'
import { usePreferencesStore } from '@/stores/preferences'
import { useModulesStore } from '@/stores/modules'
import { useRoleStore } from '@/stores/role'
import { MODULE_KEYS } from '@/modules'
import brandLogo from '@/assets/ac-logo.png'

defineProps<{
  hidden?: boolean
}>()

const route = useRoute()
const { t } = useI18n()
const prefs = usePreferencesStore().prefs
const modulesStore = useModulesStore()
const roleStore = useRoleStore()
/** Label of the role currently selected in the switcher */
const currentRoleLabel = computed(
  () => (roleStore.effectiveRole ? roleStore.roleLabel(roleStore.effectiveRole) : '—')
)

// The clock appears below the menu only when the timezone placement is "sidebar"
// and its module is enabled; other placements render the widget in the header or tab bar.
const showTimezone = computed(
  () =>
    prefs.widgets.timezone === 'sidebar' && modulesStore.enabled(MODULE_KEYS.headerTimezone)
)

// The role switcher appears below the menu only when its placement is "sidebar".
const showRole = computed(
  () => prefs.widgets.role === 'sidebar' && modulesStore.enabled(MODULE_KEYS.headerRole)
)
const visibleSidebarWidgets = computed(() =>
  sortByWidgetOrder(
    [
      { key: 'timezone', visible: showTimezone.value },
      { key: 'role', visible: showRole.value },
    ].filter((item) => item.visible),
    prefs.widgetOrder
  )
)

const activeMenu = computed(() => route.path)

const menuCollapsed = computed(() => prefs.collapseMenu)
const isResizing = ref(false)

const sidebarWidth = computed({
  get: () => prefs.sidebarWidth,
  set: (value: number) => {
    prefs.sidebarWidth = clampSidebarWidth(value)
  },
})

const startResize = (e: MouseEvent) => {
  if (menuCollapsed.value) return
  isResizing.value = true
  const startX = e.clientX
  const startWidth = sidebarWidth.value

  const onMouseMove = (ev: MouseEvent) => {
    const delta = ev.clientX - startX
    sidebarWidth.value = Math.min(
      SIDEBAR_WIDTH_MAX,
      Math.max(SIDEBAR_WIDTH_MIN, startWidth + delta)
    )
  }

  const onMouseUp = () => {
    isResizing.value = false
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
  }

  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
}

const currentTimeZone = computed(() => prefs.timezone)
const timeZoneLabel = computed(() => timeZoneShortLabel(currentTimeZone.value))
const now = ref(new Date())
let clockTimer: ReturnType<typeof setInterval> | null = null
const clockText = computed(() => formatZonedDateTime(now.value, currentTimeZone.value))

const onTimezoneChange = (zone: string) => {
  prefs.timezone = zone
  ElMessage.success(t('message.timezoneSwitched', { zone: timeZoneLabel.value }))
}

onMounted(() => {
  clockTimer = setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer)
})
</script>

<style scoped lang="scss">
.sidebar {
  position: relative;
  width: var(--amms-sidebar-width);
  flex-shrink: 0;
  background: var(--amms-sidebar-bg);
  display: flex;
  flex-direction: column;
  transition: width 0.3s;

  &.resizing {
    transition: none;
  }
}

.sidebar-logo {
  height: var(--amms-header-height);
  display: flex;
  align-items: center;
  padding: 0 18px;
  gap: 10px;
  background: var(--amms-sidebar-head-bg);
  box-shadow: var(--amms-sidebar-shadow);
  overflow: hidden;
  transition: padding 0.3s;

  .brand-icon {
    width: 30px;
    height: 30px;
    object-fit: contain;
    flex-shrink: 0;
  }

  .brand-text {
    color: var(--amms-sidebar-logo-text);
    font-size: calc(16px * var(--amms-font-scale));
    font-weight: 600;
    letter-spacing: 0.3px;
    white-space: nowrap;
  }
}

.sidebar.collapsed {
  width: var(--amms-sidebar-collapsed-width);

  .sidebar-logo {
    padding: 0 20px;
    justify-content: center;
  }
}

.time-bar {
  height: 44px;
  background: var(--amms-sidebar-bg);
  border-top: 1px solid var(--amms-border);
  display: flex;
  align-items: center;
  padding: 0;
  flex-shrink: 0;

  &:hover {
    background: color-mix(in srgb, var(--amms-menu-text) 12%, var(--amms-sidebar-bg));
  }

  :deep(.el-dropdown) {
    display: block;
    width: 100%;
    height: 100%;
  }

  .time-trigger {
    display: flex;
    align-items: center;
    gap: 5px;
    width: 100%;
    height: 100%;
    padding: 0 16px;
    border-radius: 0;
    cursor: pointer;
    transition: background 0.2s;
    outline: none;
    min-width: 0;
  }

  .time-icon {
    font-size: 14px;
    color: var(--amms-menu-text);
    flex-shrink: 0;
  }

  .time-label {
    font-size: calc(10px * var(--amms-font-scale));
    color: var(--amms-menu-text);
    flex-shrink: 0;
  }

  .time-value {
    flex: 1;
    min-width: 0;
    font-size: calc(11px * var(--amms-font-scale));
    color: var(--amms-sidebar-logo-text);
    font-variant-numeric: tabular-nums;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .time-arrow {
    font-size: 12px;
    color: var(--amms-menu-text);
    flex-shrink: 0;
  }
}

.sidebar-footer {
  height: 44px;
  background: var(--amms-sidebar-bg);
  border-top: 1px solid var(--amms-border);
  display: flex;
  align-items: center;
  padding: 0;
  flex-shrink: 0;

  &:hover {
    background: color-mix(in srgb, var(--amms-menu-text) 12%, var(--amms-sidebar-bg));
  }

  :deep(.el-dropdown) {
    display: block;
    width: 100%;
    height: 100%;
    min-width: 0;
  }

  .role-trigger {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 100%;
    padding: 0 16px;
    border-radius: 0;
    cursor: pointer;
    transition: background 0.2s;
    outline: none;
    min-width: 0;
  }

  .role-icon {
    font-size: 16px;
    color: var(--amms-menu-text);
    flex-shrink: 0;
  }

  .role-label {
    flex: 1;
    min-width: 0;
    font-size: calc(13px * var(--amms-font-scale));
    color: var(--amms-menu-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .role-arrow {
    font-size: 12px;
    color: var(--amms-menu-text);
    flex-shrink: 0;
  }
}

.sidebar-resizer {
  position: absolute;
  top: 0;
  right: 0;
  width: 4px;
  height: 100%;
  cursor: col-resize;
  background: transparent;
  transition: background 0.2s;
  z-index: 10;

  &:hover,
  &.active {
    background: var(--amms-primary);
  }
}

.sidebar-menu {
  // Element Plus indents nested levels by --el-menu-base-level-padding + level * --el-menu-level-padding
  --el-menu-base-level-padding: 20px;
  --el-menu-level-padding: 26px;

  border-right: none;
  flex: 1;
  overflow-y: auto;
  padding: 6px 8px;

  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    height: 42px;
    line-height: 42px;
    margin: 2px 0;
    border-radius: var(--amms-radius);
    font-size: calc(14px * var(--amms-font-scale));
    transition: background-color 0.2s, color 0.2s;

    &:hover {
      background-color: color-mix(in srgb, var(--amms-menu-text) 10%, transparent);
    }

    .el-icon {
      color: var(--amms-menu-text);
      margin-right: 10px;
    }
  }

  :deep(.el-menu-item.is-active) {
    background-color: var(--amms-sidebar-active-bg);
    color: var(--amms-menu-active-text);

    .el-icon {
      color: var(--amms-menu-active-text);
    }
  }

  // Parent submenus stay neutral when a descendant is active; only the active leaf is highlighted.
  :deep(.el-sub-menu.is-active .el-sub-menu__title) {
    color: var(--amms-menu-text);

    .el-icon {
      color: var(--amms-menu-text);
    }
  }

  :deep(.el-menu--inline) {
    background-color: transparent;
  }
}

// Plain style: flat full-width rows without rounded corners
.nav-plain .sidebar-menu {
  padding: 0;

  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    height: 44px;
    line-height: 44px;
    margin: 0;
    border-radius: 0;
  }

  :deep(.el-menu-item.is-active) {
    background-color: var(--amms-sidebar-active-bg);
  }
}

// Collapsed: center icon-only rows on the narrow sidebar's vertical axis
.sidebar.collapsed .sidebar-menu {
  padding: 6px 0;

  :deep(.el-menu--collapse) {
    width: 100%;
  }

  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 !important;
    text-align: center;

    .el-icon {
      margin: 0 !important;
    }
  }

  // Override Element Plus's collapsed active-submenu blue rule.
  :deep(.el-sub-menu.is-active .el-sub-menu__title),
  :deep(.el-sub-menu.is-active .el-sub-menu__title .el-icon) {
    color: var(--amms-menu-text);
  }
}

.nav-plain .sidebar.collapsed .sidebar-menu {
  padding: 0;
}
</style>
