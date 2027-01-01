import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { SETTING_KEYS, userSettings } from '@/services/settings'
import { authService, isMockAuth } from '@/services/auth'
import { useMenuStore } from '@/stores/menu'
import { usePermissionStore } from '@/stores/permission'
import type { CurrentUser, LoginPayload } from '@/types/auth'

const ACTIVE_ROLE_KEY = 'amms-mock-active-role'

export const useUserStore = defineStore('user', () => {
  // Auth data is global and does not follow the personal-settings user scope
  const token = ref<string | null>(userSettings.getGlobal(SETTING_KEYS.token))
  const currentUser = ref<CurrentUser | null>(null)
  // Persisted so the settings scope still resolves before /auth/me returns
  const storedUsername = ref(userSettings.getGlobal(SETTING_KEYS.username) || '')
  /** Mock-mode role switcher: null = the union of all granted roles */
  const activeRole = ref<string | null>(isMockAuth ? localStorage.getItem(ACTIVE_ROLE_KEY) : null)

  const username = computed(() => currentUser.value?.username || storedUsername.value)
  const nickname = computed(() => currentUser.value?.nickname || username.value)

  function setToken(next: string | null): void {
    token.value = next
    if (next) userSettings.setGlobal(SETTING_KEYS.token, next)
    else userSettings.removeGlobal(SETTING_KEYS.token)
  }

  /** Load /auth/me and publish roles + permissions for the current session */
  async function fetchCurrentUser(): Promise<CurrentUser> {
    const me = await authService.me()
    currentUser.value = me
    storedUsername.value = me.username
    userSettings.setGlobal(SETTING_KEYS.username, me.username)
    usePermissionStore().apply(me.roles, me.permissions)
    return me
  }

  /** Sign in: store the access token, then load the profile (throws on failure) */
  async function login(payload: LoginPayload): Promise<void> {
    const result = await authService.login(payload)
    setToken(result.token)
    try {
      await fetchCurrentUser()
    } catch (error) {
      clearAuth()
      throw error
    }
  }

  /** Renew the access token; used by the HTTP client after a 401 */
  async function refreshToken(): Promise<boolean> {
    try {
      const result = await authService.refresh()
      if (!result?.token) return false
      setToken(result.token)
      return true
    } catch {
      return false
    }
  }

  /**
   * Mock-mode role switch: narrow the session to a single granted role (null =
   * all roles). Re-fetches /auth/me so permissions and the navigation tree are
   * recomputed against the narrowed role set. Not available against the real
   * backend (server-side authorities live in the JWT).
   */
  async function switchRole(code: string | null): Promise<void> {
    if (!isMockAuth) return
    activeRole.value = code
    if (code) localStorage.setItem(ACTIVE_ROLE_KEY, code)
    else localStorage.removeItem(ACTIVE_ROLE_KEY)
    await fetchCurrentUser()
    await useMenuStore().load()
  }

  /** Drop every piece of session state (logout, expired token, account switch) */
  function clearAuth(): void {
    setToken(null)
    currentUser.value = null
    storedUsername.value = ''
    activeRole.value = null
    localStorage.removeItem(ACTIVE_ROLE_KEY)
    userSettings.removeGlobal(SETTING_KEYS.username)
    usePermissionStore().reset()
  }

  /** Sign out: revoke on the server (best effort) and clear local state immediately */
  function logout(): void {
    void authService.logout().catch(() => undefined)
    clearAuth()
  }

  return {
    token,
    currentUser,
    username,
    nickname,
    activeRole,
    switchRole,
    login,
    logout,
    fetchCurrentUser,
    refreshToken,
    clearAuth,
  }
})
