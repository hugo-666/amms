import { http } from '@/utils/request'
import type { PresetCreatePayload, PresetItem, PresetUpdatePayload } from '@/types/page-config'

export const presetsApi = {
  list: (pluginKey?: string) =>
    http.get<PresetItem[]>('/widget/presets', pluginKey ? { pluginKey } : undefined),
  create: (payload: PresetCreatePayload) => http.post<PresetItem>('/widget/presets', payload),
  update: (id: number, payload: PresetUpdatePayload) =>
    http.put<PresetItem>(`/widget/presets/${id}`, payload),
  remove: (id: number) => http.delete<void>(`/widget/presets/${id}`),
}
