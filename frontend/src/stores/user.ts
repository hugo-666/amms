import { defineStore } from 'pinia'
import { ref } from 'vue'
import { SETTING_KEYS, userSettings } from '@/services/settings'

// Demo account whitelist: local credentials for a backend-less setup (replace with a real auth API in production)
const DEMO_CREDENTIALS: Record<string, string> = {
  admin: '123456',
  vben: 'vben123',
}

export const useUserStore = defineStore('user', () => {
  // Auth data is global and does not follow the personal-settings user scope
  const token = ref<string | null>(userSettings.getGlobal(SETTING_KEYS.token))
  const username = ref<string>(userSettings.getGlobal(SETTING_KEYS.username) || '')

  const login = async (user: string, pwd: string) => {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 500))
    if (DEMO_CREDENTIALS[user] === pwd) {
      token.value = `mock-token-${Date.now()}`
      username.value = user
      userSettings.setGlobal(SETTING_KEYS.token, token.value)
      userSettings.setGlobal(SETTING_KEYS.username, user)
      return true
    }
    return false
  }

  const logout = () => {
    token.value = null
    username.value = ''
    userSettings.removeGlobal(SETTING_KEYS.token)
    userSettings.removeGlobal(SETTING_KEYS.username)
  }

  return { token, username, login, logout }
})
