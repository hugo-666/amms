<template>
  <el-popover
    v-model:visible="visible"
    :placement="variant === 'sidebar' ? 'top-end' : 'bottom-end'"
    :width="240"
    trigger="click"
    popper-class="role-popper"
  >
    <template #reference>
      <!-- Sidebar variant renders the label chip; header variant is an icon-only trigger -->
      <div
        v-if="variant === 'sidebar'"
        class="sidebar-role-trigger"
        role="button"
        tabindex="0"
        :aria-label="t('header.widgets.role')"
        @keydown.enter="visible = !visible"
      >
        <el-icon class="role-icon"><User /></el-icon>
        <span class="role-label">{{ currentRoleLabel }}</span>
      </div>
      <el-icon
        v-else
        class="header-action role-trigger"
        role="button"
        tabindex="0"
        :aria-label="t('header.widgets.role')"
        :title="t('header.widgets.role')"
        @keydown.enter="visible = !visible"
      >
        <User />
      </el-icon>
    </template>

    <div class="role-panel">
      <div class="role-panel-head">{{ t('header.widgets.role') }}</div>
      <template v-if="canSwitch">
        <div class="role-item clickable" @click="switchTo(null)">
          <span>{{ t('common.allRoles') }}</span>
          <el-icon v-if="!userStore.activeRole" class="role-check"><Check /></el-icon>
        </div>
        <div
          v-for="role in roleStore.currentRoles"
          :key="role"
          class="role-item clickable"
          @click="switchTo(role)"
        >
          <span>{{ roleStore.roleLabel(role) }}</span>
          <el-icon v-if="userStore.activeRole === role" class="role-check"><Check /></el-icon>
        </div>
      </template>
      <template v-else>
        <div v-for="role in roleStore.currentRoles" :key="role" class="role-item">
          <span>{{ roleStore.roleLabel(role) }}</span>
          <el-icon class="role-check"><Check /></el-icon>
        </div>
      </template>
      <div v-if="!roleStore.currentRoles.length" class="role-empty">{{ t('role.noRoles') }}</div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, User } from 'lucide-vue-next'
import { isMockAuth } from '@/services/auth'
import { useRoleStore } from '@/stores/role'
import { useUserStore } from '@/stores/user'

withDefaults(defineProps<{ variant?: 'header' | 'sidebar' }>(), { variant: 'header' })

const { t } = useI18n()
const roleStore = useRoleStore()
const userStore = useUserStore()
const visible = ref(false)
/** Client-side switching works in mock mode; the real backend keeps role set fixed in the JWT. */
const canSwitch = computed(() => isMockAuth && roleStore.currentRoles.length > 1)
const currentRoleLabel = computed(() => {
  // Sidebar chip reflects the effective set: active role when narrowed, else all granted
  const active = userStore.activeRole
  const codes =
    active && roleStore.currentRoles.includes(active)
      ? [active]
      : roleStore.currentRoles
  return codes.map((code) => roleStore.roleLabel(code)).join(' / ') || '—'
})

function switchTo(role: string | null): void {
  void userStore.switchRole(role)
  visible.value = false
}
</script>

<style scoped lang="scss">
.header-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--amms-header-text);
  cursor: pointer;
  transition: color 0.2s;
  outline: none;

  &:hover {
    color: var(--amms-header-hover);
  }
}

.sidebar-role-trigger {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 8px;
  transition: background 0.2s;

  &:hover {
    background: var(--amms-inset);
  }

  .role-icon {
    flex-shrink: 0;
    color: var(--amms-text-secondary);
  }

  .role-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    color: var(--amms-text-main);
  }
}

.role-panel {
  margin: -12px;
}

.role-panel-head {
  padding: 12px 14px;
  font-size: 13px;
  font-weight: 600;
  color: var(--amms-text-secondary);
  border-bottom: 1px solid var(--amms-border);
}

.role-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 9px 14px;
  font-size: 13px;
  text-align: left;
  color: var(--amms-primary);
  font-weight: 600;

  &.clickable {
    cursor: pointer;
    transition: background 0.2s;

    &:hover {
      background: var(--amms-inset);
    }
  }
}

.role-check {
  font-size: 15px;
  color: var(--amms-primary);
  flex-shrink: 0;
}

.role-empty {
  padding: 14px;
  font-size: 13px;
  color: var(--amms-text-secondary);
}
</style>
