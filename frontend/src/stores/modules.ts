import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { MODULES, defaultModuleStates, isModuleEditable, resolveModuleEnabled, type ModulePolicy } from '@/modules'
import { getModulePolicy, loadModulePolicy } from '@/services/modules'
import { usePreferencesStore } from '@/stores/preferences'

/**
 * Global module state store.
 *
 * Owns the effective enabled state of every feature module, including the header
 * icon-button modules. The persisted user switches live in the preferences payload
 * (user-scoped settings), while the platform policy is held here. Components read
 * `enabled(key)` / `headerStates` and never inspect preferences or policy directly.
 */
export const useModulesStore = defineStore('modules', () => {
  const prefsStore = usePreferencesStore()
  /** Platform module policy (backend may force modules off or lock them on) */
  const policy = ref<ModulePolicy>(getModulePolicy())

  const featureModules = computed(() => MODULES.filter((mod) => mod.group !== 'header'))
  const headerModules = computed(() => MODULES.filter((mod) => mod.group === 'header'))

  /** Effective state of a feature module: platform policy, experimental flag and user preference */
  function enabled(key: string): boolean {
    return resolveModuleEnabled(key, prefsStore.prefs.modules, policy.value)
  }

  /** Whether the user may toggle a module in the extensions tab */
  function editable(key: string): boolean {
    return isModuleEditable(key, policy.value)
  }

  /** Effective switch states of all header modules, keyed by module key */
  const headerStates = computed<Record<string, boolean>>(() =>
    Object.fromEntries(headerModules.value.map((mod) => [mod.key, enabled(mod.key)]))
  )

  /** Number of header modules currently switched off */
  const headerDisabledCount = computed(
    () => headerModules.value.filter((mod) => !enabled(mod.key)).length
  )

  /** Update one user switch; ignored when the module is not editable. Returns whether applied. */
  function setEnabled(key: string, value: boolean): boolean {
    if (!editable(key)) return false
    prefsStore.prefs.modules[key] = value
    prefsStore.save()
    return true
  }

  /** Flip one user switch; returns whether applied. */
  function toggle(key: string): boolean {
    return setEnabled(key, !enabled(key))
  }

  /** Bulk update user switches; returns the number of applied changes. */
  function setMany(values: Record<string, boolean>): number {
    let applied = 0
    for (const [key, value] of Object.entries(values)) {
      if (setEnabled(key, value)) applied += 1
    }
    return applied
  }

  /** Restore user switches to the catalogue defaults (platform policy still applies) */
  function resetUserSwitches(): void {
    prefsStore.prefs.modules = defaultModuleStates()
    prefsStore.save()
  }

  /** Refresh the platform module policy; failures fall back to an empty policy */
  async function refreshPolicy(scope?: string): Promise<void> {
    policy.value = await loadModulePolicy(scope)
  }

  /** Apply a policy object directly (used by host integrations or after scope changes) */
  function applyPolicy(next: ModulePolicy): void {
    policy.value = next
  }

  return {
    policy,
    featureModules,
    headerModules,
    headerStates,
    headerDisabledCount,
    enabled,
    editable,
    setEnabled,
    toggle,
    setMany,
    resetUserSwitches,
    refreshPolicy,
    applyPolicy,
  }
})
