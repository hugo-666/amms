import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { rolesService } from '@/services/roles'
import { PERMISSIONS } from '@/config/permissions'
import { i18n } from '@/locales'
import { usePermissionStore } from '@/stores/permission'
import { useUserStore } from '@/stores/user'
import type { PermissionItem, PermissionTreeNode, RoleCreatePayload, RoleItem, RoleUpdatePayload } from '@/types/role'

const translate = i18n.global.t as unknown as (key: string) => string
const hasMessage = i18n.global.te as unknown as (key: string) => boolean

/**
 * Role store: role management CRUD (list + permission catalog + create/update/delete)
 * gated by permission flags, plus label resolution for the signed-in user's real roles
 * (from `/auth/me`, no local role switching).
 */
export const useRoleStore = defineStore('role', () => {
  const roles = ref<RoleItem[]>([])
  const permissions = ref<PermissionItem[]>([])
  /** M/C/F permission resource tree for the authorization drawer */
  const permissionTree = ref<PermissionTreeNode[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const permissionStore = usePermissionStore()
  const userStore = useUserStore()

  const canCreate = computed(() => permissionStore.hasPermission(PERMISSIONS.systemRoleCreate))
  const canUpdate = computed(() => permissionStore.hasPermission(PERMISSIONS.systemRoleUpdate))
  const canDelete = computed(() => permissionStore.hasPermission(PERMISSIONS.systemRoleDelete))
  /** Full role codes granted to the signed-in user (not narrowed by the mock switcher) */
  const currentRoles = computed(
    () => userStore.currentUser?.grantedRoles ?? userStore.currentUser?.roles ?? []
  )

  /** Localized label for a role code; falls back to the loaded role name, then the raw code */
  function roleLabel(code: string): string {
    const key = `common.roles.${code}`
    if (hasMessage(key)) return translate(key)
    return roles.value.find((role) => role.code === code)?.name ?? code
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
    currentRoles,
    roleLabel,
    fetchRoles,
    fetchPermissions,
    loadAll,
    createRole,
    updateRole,
    removeRole,
    reset,
  }
})
