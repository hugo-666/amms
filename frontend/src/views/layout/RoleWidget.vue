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
        v-for="role in roleStore.switchableRoles"
        :key="role.code"
        type="button"
        class="role-item"
        :class="{ active: role.code === roleStore.effectiveRole }"
        @click="selectRole(role.code)"
      >
        <span>{{ role.name }}</span>
        <el-icon v-if="role.code === roleStore.effectiveRole" class="role-check"><Check /></el-icon>
      </button>
      <div v-if="!roleStore.switchableRoles.length" class="role-empty">{{ t('role.noRoles') }}</div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, User } from 'lucide-vue-next'
import { useRoleStore } from '@/stores/role'

const { t } = useI18n()
const roleStore = useRoleStore()
const visible = ref(false)

const selectRole = (code: string) => {
  visible.value = false
  roleStore.setRole(code)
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
  font-size: 13px;
  text-align: left;
  color: var(--amms-text-main);
  font-weight: 400;
  border: 0;
  background: transparent;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover {
    background: var(--amms-inset);
    color: var(--amms-primary);
  }

  /* Selected role: primary colour + tinted row + check mark */
  &.active {
    color: var(--amms-primary);
    font-weight: 600;
    background: color-mix(in srgb, var(--amms-primary) 10%, transparent);
    box-shadow: inset 3px 0 0 var(--amms-primary);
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
