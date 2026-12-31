import { http } from '@/utils/request'
import type { ModulePolicy } from '@/modules'

export interface ModulePolicyResponse {
  modules: ModulePolicy
}

export const modulesApi = {
  policy: async (): Promise<ModulePolicy> => {
    const data = await http.get<ModulePolicyResponse>('/modules/policy')
    return data?.modules ?? {}
  },
}
