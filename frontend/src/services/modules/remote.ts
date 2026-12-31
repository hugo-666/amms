// Module policy adapters.
//
// LocalModulePolicyService is the no-backend default: every module follows the user preference.
//
// HttpModulePolicyService talks to an optional backend endpoint, enabled by VITE_MODULES_API_BASE:
//   GET {apiBase}/modules?scope={user}
//   -> 200 { "modules": { "systemManagement": { "enabled": true }, "marketplace": { "enabled": false } } }
// A flat map without the "modules" wrapper is also accepted.
// Rule semantics: enabled=false disables the module regardless of local settings;
// locked=true with enabled=true forces the module on. Missing keys keep the local behaviour.

import type { ModulePolicy, ModulePolicyItem } from '@/modules'
import type { ModulePolicyService } from './types'

export class LocalModulePolicyService implements ModulePolicyService {
  async load(): Promise<ModulePolicy> {
    return {}
  }
}

export interface RemoteModuleOptions {
  apiBase: string
  fetchImpl?: typeof fetch
}

/** Accept both `{ modules: {...} }` and a flat `{ key: {...} }` payload. */
export function normalizeModulePolicy(payload: unknown): ModulePolicy {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {}
  const source = payload as Record<string, unknown>
  const raw =
    source.modules && typeof source.modules === 'object' && !Array.isArray(source.modules)
      ? (source.modules as Record<string, unknown>)
      : source
  const policy: ModulePolicy = {}
  for (const [key, value] of Object.entries(raw)) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue
    const rule = value as Record<string, unknown>
    if (typeof rule.enabled !== 'boolean') continue
    const item: ModulePolicyItem = { enabled: rule.enabled }
    if (rule.locked === true) item.locked = true
    policy[key] = item
  }
  return policy
}

export class HttpModulePolicyService implements ModulePolicyService {
  private readonly apiBase: string
  private readonly fetchImpl: typeof fetch

  constructor(options: RemoteModuleOptions) {
    this.apiBase = options.apiBase.replace(/\/+$/, '')
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async load(scope?: string): Promise<ModulePolicy> {
    const query = scope ? `?scope=${encodeURIComponent(scope)}` : ''
    const res = await this.fetchImpl(`${this.apiBase}/modules${query}`, { credentials: 'include' })
    if (!res.ok) throw new Error(`Failed to load module policy: ${res.status}`)
    return normalizeModulePolicy(await res.json())
  }
}
