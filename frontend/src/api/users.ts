import { http } from '@/utils/request'
import type { ActiveRoleResult, UserRoleSummary } from '@/types/auth'
import type { SettingPatch, UserSettings } from '@/types/settings'

export const usersApi = {
  roles: () => http.get<UserRoleSummary[]>('/users/me/roles'),
  setActiveRole: (role: string) => http.post<ActiveRoleResult>('/users/me/active-role', { role }),
  getSettings: () => http.get<UserSettings>('/users/me/settings'),
  saveSettings: (settings: UserSettings) => http.put<UserSettings>('/users/me/settings', settings),
  patchSetting: (key: string, patch: SettingPatch | string) =>
    http.patch<void>(
      `/users/me/settings/${encodeURIComponent(key)}`,
      typeof patch === 'string' ? { value: patch } : patch
    ),
}
