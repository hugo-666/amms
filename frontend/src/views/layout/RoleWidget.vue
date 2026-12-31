<template>
  <el-popover
    v-model:visible="visible"
    placement="bottom-end"
    :width="240"
    trigger="click"
    popper-class="role-popper"
  >
    <template #reference>
      <el-icon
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
      <button
        v-for="role in ROLE_KEYS"
        :key="role"
        type="button"
        class="role-item"
        :class="{ active: role === roleStore.currentRole }"
        @click="selectRole(role)"
      >
        <span>{{ t(`common.roles.${role}`) }}</span>
        <el-icon v-if="role === roleStore.currentRole" class="role-check"><Check /></el-icon>
      </button>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, User } from 'lucide-vue-next'
import { ROLE_KEYS, useRoleStore, type RoleKey } from '@/stores/role'

const { t } = useI18n()
const roleStore = useRoleStore()
const visible = ref(false)

const selectRole = (role: RoleKey) => {
  visible.value = false
  roleStore.setRole(role)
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
  border: none;
  background: transparent;
  font: inherit;
  font-size: 13px;
  text-align: left;
  color: var(--amms-text-main);
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: var(--amms-pref-card);
  }

  &.active {
    color: var(--amms-primary);
    font-weight: 600;
  }
}

.role-check {
  font-size: 15px;
  color: var(--amms-primary);
  flex-shrink: 0;
}
</style>
