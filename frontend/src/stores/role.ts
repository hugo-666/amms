import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { rolesService } from '@/services/roles'
import { PERMISSIONS } from '@/config/permissions'
import { i18n } from '@/locales'
import { SETTING_KEYS, userSettings } from '@/services/settings'
import { usePermissionStore } from '@/stores/permission'
import { useUserStore } from '@/stores/user'
import type { PermissionItem, PermissionTreeNode, RoleCreatePayload, RoleItem, RoleUpdatePayload } from '@/types/role'

const translate = i18n.global.t as unknown as (key: string) => string
const hasMessage = i18n.global.te as unknown as (key: string) => boolean

/** Role code selected in the switcher; persisted per user scope */
const readRole = (): string => userSettings.get(SETTING_KEYS.role) ?? ''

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
  const currentRole = ref<string>(readRole())
  const permissionStore = usePermissionStore()
  const userStore = useUserStore()

  const canCreate = computed(() => permissionStore.hasPermission(PERMISSIONS.systemRoleCreate))
  const canUpdate = computed(() => permissionStore.hasPermission(PERMISSIONS.systemRoleUpdate))
  const canDelete = computed(() => permissionStore.hasPermission(PERMISSIONS.systemRoleDelete))
  /** Role codes granted to the signed-in user */
  const currentRoles = computed(() => userStore.currentUser?.roles ?? [])

  /**
   * Roles offered by the switcher: the roles actually granted to the signed-in
   * account, labelled with the real role name from the backend.
   */
  const switchableRoles = computed<RoleItem[]>(() => {
    const names = userStore.currentUser?.roleNames ?? {}
    return currentRoles.value.map((code) => ({
      id: 0,
      code,
      name: names[code] ?? roles.value.find((role) => role.code === code)?.name ?? code,
      builtin: false,
      userCount: 0,
      permissionCodes: [],
    }))
  })

  /**
   * Effective selection: the persisted role while it is still granted, otherwise
   * the first granted role (so the switcher always shows a valid role).
   */
  const effectiveRole = computed<string>(
    () =>
      (currentRole.value && switchableRoles.value.some((role) => role.code === currentRole.value)
        ? currentRole.value
        : switchableRoles.value[0]?.code ?? ''),
  )

  /** Label for a role code: backend name first, then i18n, then the raw code */
  function roleLabel(code: string): string {
    const backendName = userStore.currentUser?.roleNames?.[code]
    if (backendName) return backendName
    const key = `common.roles.${code}`
    if (hasMessage(key)) return translate(key)
    return roles.value.find((role) => role.code === code)?.name ?? code
  }

  /** Select a role in the switcher (client-side preference, persisted per user scope) */
  function setRole(role: string): void {
    if (role === currentRole.value) return
    currentRole.value = role
    userSettings.set(SETTING_KEYS.role, role)
    ElMessage.success(translate('message.roleSwitched', { role: roleLabel(role) }))
  }

  /** Re-read the persisted role (account scope switch) */
  function reload(): void {
    currentRole.value = readRole()
  }

  /** Drop a persisted role that is no longer granted (role revoked from the account) */
  function clearIfNotGranted(): void {
    if (!currentRole.value) return
    if (switchableRoles.value.some((role) => role.code === currentRole.value)) return
    currentRole.value = ''
    userSettings.remove(SETTING_KEYS.role)
  }

  // A revoked role must not linger in the switcher.
  watch(switchableRoles, () => clearIfNotGranted(), { deep: true })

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
    effectiveRole,
    switchableRoles,
    roleLabel,
    setRole,
    reload,
    clearIfNotGranted,
    fetchRoles,
    fetchPermissions,
    loadAll,
    createRole,
    updateRole,
    removeRole,
    reset,
  }
})
