import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { rolesService } from '@/services/roles'
import { PERMISSIONS } from '@/config/permissions'
import { i18n } from '@/locales'
import { SETTING_KEYS, userSettings } from '@/services/settings'
import { usePermissionStore } from '@/stores/permission'
import { useUserStore } from '@/stores/user'
import type { PermissionItem, PermissionTreeNode, RoleCreatePayload, RoleItem, RoleUpdatePayload } from '@/types/role'

/**
 * Roles offered by the header/sidebar switcher. The switcher is a client-side
 * view preference (which role's workspace is shown), independent of the roles
 * the signed-in account actually holds.
 */
export const ROLE_KEYS = ['admin', 'engineer', 'planner', 'observer'] as const
export type RoleKey = (typeof ROLE_KEYS)[number]

const translate = i18n.global.t as unknown as (key: string) => string
const hasMessage = i18n.global.te as unknown as (key: string) => boolean

const readRole = (): RoleKey => {
  const saved = userSettings.get(SETTING_KEYS.role)
  return ROLE_KEYS.includes(saved as RoleKey) ? (saved as RoleKey) : ROLE_KEYS[0]
}

/**
 * Role store: role management CRUD (list + permission catalog + create/update/delete)
 * gated by permission flags, plus the client-side role selection shared by the
 * sidebar footer, header/tab-bar widget and user menu.
 */
export const useRoleStore = defineStore('role', () => {
  const roles = ref<RoleItem[]>([])
  const permissions = ref<PermissionItem[]>([])
  /** M/C/F permission resource tree for the authorization drawer */
  const permissionTree = ref<PermissionTreeNode[]>([])
  const loading = ref(false)
  const saving = ref(false)
  /** Role currently selected in the switcher (persisted per user scope) */
  const currentRole = ref<RoleKey>(readRole())
  const permissionStore = usePermissionStore()
  const userStore = useUserStore()

  const canCreate = computed(() => permissionStore.hasPermission(PERMISSIONS.systemRoleCreate))
  const canUpdate = computed(() => permissionStore.hasPermission(PERMISSIONS.systemRoleUpdate))
  const canDelete = computed(() => permissionStore.hasPermission(PERMISSIONS.systemRoleDelete))
  /** Role codes granted to the signed-in user */
  const currentRoles = computed(() => userStore.currentUser?.roles ?? [])

  /** Localized label for a role code; falls back to the loaded role name, then the raw code */
  function roleLabel(code: string): string {
    const key = `common.roles.${code}`
    if (hasMessage(key)) return translate(key)
    return roles.value.find((role) => role.code === code)?.name ?? code
  }

  /** Select a role in the switcher (client-side preference, persisted per user scope) */
  function setRole(role: RoleKey): void {
    if (role === currentRole.value) return
    currentRole.value = role
    userSettings.set(SETTING_KEYS.role, role)
    ElMessage.success(translate('message.roleSwitched', { role: translate(`common.roles.${role}`) }))
  }

  /** Re-read the persisted role (account scope switch) */
  function reload(): void {
    currentRole.value = readRole()
  }

  async function fetchRoles(): Promise<RoleItem[]> {
    roles.value = await rolesService.list()
    return roles.value
  }

  async function fetchPermissions(): Promise<PermissionItem[]> {
    permissions.value = await rolesService.permissions()
    return permissions.value
  }

  async function fetchPermissionTree(): Promise<PermissionTreeNode[]> {
    permissionTree.value = await rolesService.permissionTree()
    return permissionTree.value
  }

  async function loadAll(): Promise<void> {
    loading.value = true
    try {
      await Promise.all([fetchRoles(), fetchPermissions(), fetchPermissionTree()])
    } finally {
      loading.value = false
    }
  }

  async function createRole(payload: RoleCreatePayload): Promise<RoleItem> {
    saving.value = true
    try {
      const created = await rolesService.create(payload)
      roles.value = [...roles.value, created]
      return created
    } finally {
      saving.value = false
    }
  }

  async function updateRole(id: number, payload: RoleUpdatePayload): Promise<RoleItem> {
    saving.value = true
    try {
      const updated = await rolesService.update(id, payload)
      roles.value = roles.value.map((role) => (role.id === updated.id ? updated : role))
      return updated
    } finally {
      saving.value = false
    }
  }

  async function removeRole(id: number): Promise<void> {
    saving.value = true
    try {
      await rolesService.remove(id)
      roles.value = roles.value.filter((role) => role.id !== id)
    } finally {
      saving.value = false
    }
  }

  /** Clear cached management data on account switch / sign-out */
  function reset(): void {
    roles.value = []
    permissions.value = []
    permissionTree.value = []
    loading.value = false
    saving.value = false
  }

  return {
    roles,
    permissions,
    permissionTree,
    loading,
    saving,
    canCreate,
    canUpdate,
    canDelete,
    currentRole,
    currentRoles,
    roleLabel,
    setRole,
    reload,
    fetchRoles,
    fetchPermissions,
    loadAll,
    createRole,
    updateRole,
    removeRole,
    reset,
  }
})
