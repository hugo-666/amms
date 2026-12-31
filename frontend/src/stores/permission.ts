// Access control state for the current session: roles and permission codes
// come from `GET /auth/me` (see stores/user.ts -> fetchCurrentUser).
// Everything here is a UI gate only; the backend must enforce the same rules.

import { defineStore } from 'pinia'
import { ref } from 'vue'

/** Access requirement carried by route meta and menu nodes */
export interface AccessRequirement {
  /** Any-of role codes; empty / undefined means no role requirement */
  roles?: string[]
  /** Any-of permission codes; empty / undefined means no permission requirement */
  permissions?: string[]
}

const toList = (value: string | string[] | undefined): string[] | undefined => {
  if (value === undefined) return undefined
  return Array.isArray(value) ? value : [value]
}

/** Whether one granted entry covers the required code (`*`, exact, or `prefix:*`) */
function covers(granted: string, required: string): boolean {
  if (granted === '*' || granted === required) return true
  if (!granted.endsWith(':*')) return false
  const prefix = granted.slice(0, -1)
  return required.startsWith(prefix)
}

/** True when nothing is required, or at least one granted entry covers one required entry */
function satisfies(granted: string[], required: string[] | undefined): boolean {
  if (!required || required.length === 0) return true
  if (granted.length === 0) return false
  return required.some((need) => granted.some((have) => covers(have, need)))
}

export const usePermissionStore = defineStore('permission', () => {
  const roles = ref<string[]>([])
  const permissions = ref<string[]>([])
  /** Profile loaded for the current session (reset on logout / 401) */
  const loaded = ref(false)

  function apply(nextRoles: string[] = [], nextPermissions: string[] = []): void {
    roles.value = [...nextRoles]
    permissions.value = [...nextPermissions]
    loaded.value = true
  }

  function reset(): void {
    roles.value = []
    permissions.value = []
    loaded.value = false
  }

  function hasRole(required?: string | string[]): boolean {
    return satisfies(roles.value, toList(required))
  }

  function hasPermission(required?: string | string[]): boolean {
    return satisfies(permissions.value, toList(required))
  }

  /** Check roles AND permissions declared on a route / menu node */
  function canAccess(requirement: AccessRequirement = {}): boolean {
    return hasRole(requirement.roles) && hasPermission(requirement.permissions)
  }

  return { roles, permissions, loaded, apply, reset, hasRole, hasPermission, canAccess }
})
