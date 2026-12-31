import type { ModulePolicy } from '@/modules'

/** Loads the platform module policy; the default local implementation allows everything. */
export interface ModulePolicyService {
  load(scope?: string): Promise<ModulePolicy>
}
