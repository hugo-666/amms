import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { i18n } from '@/locales'
import { SETTING_KEYS, userSettings } from '@/services/settings'

export const ROLE_KEYS = ['admin', 'engineer', 'planner', 'observer'] as const
export type RoleKey = (typeof ROLE_KEYS)[number]

const readRole = (): RoleKey => {
  const saved = userSettings.get(SETTING_KEYS.role)
  return ROLE_KEYS.includes(saved as RoleKey) ? (saved as RoleKey) : ROLE_KEYS[0]
}

/** Shared role selection used by the sidebar footer, header/tab-bar widget and user menu. */
export const useRoleStore = defineStore('role', () => {
  const currentRole = ref<RoleKey>(readRole())

  function reload() {
    currentRole.value = readRole()
  }

  function setRole(role: RoleKey) {
    if (role === currentRole.value) return
    currentRole.value = role
    userSettings.set(SETTING_KEYS.role, role)
    const t = i18n.global.t
    ElMessage.success(t('message.roleSwitched', { role: t(`common.roles.${role}`) }))
  }

  return { currentRole, reload, setRole }
})
