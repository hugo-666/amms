import { http } from '@/utils/request'
import type {
  ComponentSavePayload,
  ModuleComponentItem,
  ModuleItem,
  ModuleSavePayload,
  SubscriptionPayload,
} from '@/types/page-config'

export const marketApi = {
  list: () => http.get<ModuleItem[]>('/market/modules'),
  createModule: (payload: ModuleSavePayload) => http.post<ModuleItem>('/market/modules', payload),
  updateModule: (id: number, payload: ModuleSavePayload) =>
    http.put<ModuleItem>(`/market/modules/${id}`, payload),
  publishModule: (id: number) => http.post<ModuleItem>(`/market/modules/${id}/publish`),
  deleteModule: (id: number) => http.delete<void>(`/market/modules/${id}`),
  createComponent: (moduleId: number, payload: ComponentSavePayload) =>
    http.post<ModuleComponentItem>(`/market/modules/${moduleId}/components`, payload),
  updateComponent: (id: number, payload: ComponentSavePayload) =>
    http.put<ModuleComponentItem>(`/market/components/${id}`, payload),
  deleteComponent: (id: number) => http.delete<void>(`/market/components/${id}`),
  subscribe: (payload: SubscriptionPayload) => http.post<void>('/market/subscriptions', payload),
  unsubscribe: (moduleId: number) => http.delete<void>(`/market/subscriptions/${moduleId}`),
}
