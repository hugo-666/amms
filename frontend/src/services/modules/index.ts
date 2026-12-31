// Unified entry point for the platform module policy.
// The router guard, menus, header widgets and workbench read the loaded policy through the
// preferences store, so the backend can gate modules without touching any component.

import type { ModulePolicy } from '@/modules'
import { HttpModulePolicyService, LocalModulePolicyService } from './remote'
import type { ModulePolicyService } from './types'

function createService(): ModulePolicyService {
  const env = typeof import.meta !== 'undefined' ? import.meta.env : undefined
  const apiBase = env?.VITE_MODULES_API_BASE
  if (apiBase) return new HttpModulePolicyService({ apiBase })
  return new LocalModulePolicyService()
}

let service: ModulePolicyService = createService()
let policy: ModulePolicy = {}

export function getModulePolicy(): ModulePolicy {
  return policy
}

export function setModulePolicy(next: ModulePolicy): void {
  policy = next ?? {}
}

/** Only for tests or hot-swapping adapters at runtime */
export function setModulePolicyService(next: ModulePolicyService): void {
  service = next
}

/** Load the policy for a user scope; network or payload errors fall back to an empty policy. */
export async function loadModulePolicy(scope?: string): Promise<ModulePolicy> {
  try {
    policy = await service.load(scope)
  } catch {
    policy = {}
  }
  return policy
}

export { HttpModulePolicyService, LocalModulePolicyService, normalizeModulePolicy } from './remote'
export type { ModulePolicyService } from './types'
