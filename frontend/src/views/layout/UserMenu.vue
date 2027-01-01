<template>
  <el-popover placement="bottom-end" :width="240" trigger="click" popper-class="user-menu-popper">
    <template #reference>
      <div class="avatar-trigger" :title="t('app.userMenu')">
        <el-avatar :size="32">{{ avatarText }}</el-avatar>
      </div>
    </template>

    <div class="user-menu">
      <div class="user-menu-header">
        <el-avatar :size="48" class="user-menu-avatar">{{ avatarText }}</el-avatar>
        <div class="user-menu-info">
          <div class="user-menu-name-row">
            <span class="user-menu-name">{{ username || 'Admin' }}</span>
            <span class="user-menu-pro">Pro</span>
          </div>
          <div class="user-menu-email">{{ email }}</div>
        </div>
      </div>

      <div class="user-menu-items">
        <template v-for="item in orderedUserWidgets" :key="item">
          <div v-if="item === 'preferences'" class="user-menu-item" @click="onAction('preferences')">
            <el-icon><UserCog /></el-icon>
            <span>{{ t('pref.title') }}</span>
          </div>

          <div v-else-if="item === 'role'" class="user-menu-role">
            <div class="user-menu-item user-menu-role-head">
              <el-icon><User /></el-icon>
              <span class="user-menu-role-label">{{ t('header.widgets.role') }}</span>
            </div>
            <div v-if="roleStore.currentRoles.length" class="user-menu-role-options">
              <div
                v-if="canSwitch"
                class="user-menu-role-option"
                :class="{ active: !userStore.activeRole }"
                @click="switchTo(null)"
              >
                <span>{{ t('common.allRoles') }}</span>
                <el-icon v-if="!userStore.activeRole"><Check /></el-icon>
              </div>
              <div
                v-for="role in roleStore.currentRoles"
                :key="role"
                class="user-menu-role-option"
                :class="{ active: canSwitch ? userStore.activeRole === role : true }"
                @click="switchTo(role)"
              >
                <span>{{ roleStore.roleLabel(role) }}</span>
                <el-icon v-if="canSwitch ? userStore.activeRole === role : true"><Check /></el-icon>
              </div>
            </div>
          </div>
        </template>

        <div class="user-menu-item" @click="onAction('profile')">
          <el-icon><User /></el-icon>
          <span>{{ t('app.profile') }}</span>
        </div>
        <div class="user-menu-item" @click="onAction('help')">
          <el-icon><CircleQuestionMark /></el-icon>
          <span>{{ t('app.help') }}</span>
        </div>
        <template v-if="showLogout">
          <div class="user-menu-divider" />
          <div class="user-menu-item logout" @click="onAction('logout')">
            <el-icon><LogOut /></el-icon>
            <span>{{ t('app.logout') }}</span>
          </div>
        </template>
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { Check, CircleQuestionMark, LogOut, User, UserCog } from 'lucide-vue-next'
import { isMockAuth } from '@/services/auth'
import { usePreferencesStore } from '@/stores/preferences'
import { useModulesStore } from '@/stores/modules'
import { useRoleStore } from '@/stores/role'
import { useUserStore } from '@/stores/user'
import { MODULE_KEYS } from '@/modules'
import { sortByWidgetOrder } from '@/config/preferences'

defineProps<{ username: string; avatarText: string; email?: string }>()
const emit = defineEmits<{ logout: []; preferences: [] }>()
const { t } = useI18n()
const prefs = usePreferencesStore().prefs
const modulesStore = useModulesStore()
const roleStore = useRoleStore()
const userStore = useUserStore()
/** Client-side switching works in mock mode; the real backend keeps role set fixed in the JWT. */
const canSwitch = computed(() => isMockAuth && roleStore.currentRoles.length > 1)

function switchTo(role: string | null): void {
  void userStore.switchRole(role)
}

const showPreferences = computed(
  () =>
    prefs.widgets.preferences === 'userMenu' &&
    modulesStore.enabled(MODULE_KEYS.headerPreferences)
)
const showRole = computed(
  () => prefs.widgets.role === 'userMenu' && modulesStore.enabled(MODULE_KEYS.headerRole)
)
const orderedUserWidgets = computed(() =>
  sortByWidgetOrder(
    ['preferences', 'role']
      .filter((key) => (key === 'preferences' ? showPreferences.value : showRole.value))
      .map((key) => ({ key })),
    prefs.widgetOrder
  ).map((item) => item.key)
)
// Keep sign out in the avatar menu when placed there, or as the fallback when
// the opt-in header logout tool is switched off (so the user is never locked in).
const showLogout = computed(
  () =>
    prefs.widgets.logout === 'userMenu' || !modulesStore.enabled(MODULE_KEYS.headerLogout)
)
const onAction = (action: string) => {
  if (action === 'logout') {
    emit('logout')
    return
  }
  if (action === 'preferences') {
    emit('preferences')
    return
  }
  ElMessage.info(t('app.placeholderAction', { action: t(`app.${action}`) }))
}
</script>

<style scoped lang="scss">
.avatar-trigger {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}

.user-menu {
  margin: -12px -16px;
}

.user-menu-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 16px;
  border-bottom: 1px solid var(--amms-border);

  .user-menu-avatar {
    flex-shrink: 0;
  }

  .user-menu-info {
    min-width: 0;
    flex: 1;
  }

  .user-menu-name-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .user-menu-name {
    font-size: 15px;
    font-weight: 600;
    color: var(--amms-text-main);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .user-menu-pro {
    flex-shrink: 0;
    font-size: 11px;
    color: #16a34a;
    background: #dcfce7;
    padding: 1px 6px;
    border-radius: 4px;
  }

  .user-menu-email {
    font-size: 12px;
    color: var(--amms-text-secondary);
    margin-top: 3px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.user-menu-items {
  padding: 6px 0;
}

.user-menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 40px;
  padding: 0 16px;
  font-size: 14px;
  color: var(--amms-text-main);
  cursor: pointer;
  transition: background 0.2s;

  .el-icon {
    font-size: 17px;
    color: var(--amms-text-secondary);
  }

  &:hover {
    background: rgba(64, 158, 255, 0.08);

    .el-icon {
      color: var(--amms-primary);
    }
  }

  &.logout {
    color: #ef4444;

    .el-icon {
      color: #ef4444;
    }
  }
}

.user-menu-role-label {
  flex: 1;
  min-width: 0;
}

.user-menu-role-head {
  cursor: default;

  &:hover {
    background: transparent;

    .el-icon {
      color: var(--amms-text-secondary);
    }
  }
}

.user-menu-role-options {
  background: var(--amms-pref-card);
  padding: 4px 0;
}

.user-menu-role-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 34px;
  padding: 6px 16px 6px 45px;
  font-size: 12px;
  color: var(--amms-text-secondary);
  transition: background 0.2s;
  cursor: pointer;

  &:hover {
    background: var(--amms-inset);
  }

  .el-icon {
    font-size: 14px;
    color: var(--amms-primary);
    flex-shrink: 0;
  }

  &.active {
    color: var(--amms-primary);
    font-weight: 600;
  }
}

.user-menu-divider {
  height: 1px;
  background: var(--amms-border);
  margin: 6px 0;
}
</style>
