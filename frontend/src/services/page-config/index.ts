// Menu / page / preset adapter. Default: real backend API; in DEV + mock mode a
// lazily loaded localStorage-backed implementation mirrors the Flyway V4 seeds.
import { menusApi } from '@/api/menus'
import { pagesApi } from '@/api/pages'
import { presetsApi } from '@/api/presets'
import type {
  MenuCreatePayload,
  MenuNode,
  MenuUpdatePayload,
  PageItem,
  PageVersionItem,
  PresetCreatePayload,
  PresetItem,
  PresetUpdatePayload,
} from '@/types/page-config'

const useMock = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === 'mock'
const mock = () => import('./mock-page-config')

export const pageConfigService = {
  async menuTree(): Promise<MenuNode[]> {
    if (useMock) return (await mock()).mockMenuTree()
    return menusApi.tree()
  },
  async menuAll(): Promise<MenuNode[]> {
    if (useMock) return (await mock()).mockMenuAll()
    return menusApi.all()
  },
  async menuCreate(payload: MenuCreatePayload): Promise<MenuNode> {
    if (useMock) return (await mock()).mockMenuCreate(payload)
    return menusApi.create(payload)
  },
  async menuUpdate(id: number, payload: MenuUpdatePayload): Promise<MenuNode> {
    if (useMock) return (await mock()).mockMenuUpdate(id, payload)
    return menusApi.update(id, payload)
  },
  async menuDelete(id: number): Promise<void> {
    if (useMock) return (await mock()).mockMenuDelete(id)
    return menusApi.remove(id)
  },

  async pageList(): Promise<PageItem[]> {
    if (useMock) return (await mock()).mockPageList()
    return pagesApi.list()
  },
  async pageGet(id: number): Promise<PageItem> {
    if (useMock) return (await mock()).mockPageGet(id)
    return pagesApi.get(id)
  },
  async pageRuntime(code: string): Promise<PageItem> {
    if (useMock) return (await mock()).mockPageRuntime(code)
    return pagesApi.runtime(code)
  },
  async pageSaveDraft(id: number, layoutJson: string, changeNote?: string): Promise<PageItem> {
    if (useMock) return (await mock()).mockPageSaveDraft(id, layoutJson, changeNote)
    return pagesApi.saveDraft(id, layoutJson, changeNote)
  },
  async pagePublish(id: number, changeNote?: string): Promise<PageItem> {
    if (useMock) return (await mock()).mockPagePublish(id, changeNote)
    return pagesApi.publish(id, changeNote)
  },
  async pageRollback(id: number, version: number): Promise<PageItem> {
    if (useMock) return (await mock()).mockPageRollback(id, version)
    return pagesApi.rollback(id, version)
  },
  async pageVersions(id: number): Promise<PageVersionItem[]> {
    if (useMock) return (await mock()).mockPageVersions(id)
    return pagesApi.versions(id)
  },

  async presetList(pluginKey?: string): Promise<PresetItem[]> {
    if (useMock) return (await mock()).mockPresetList(pluginKey)
    return presetsApi.list(pluginKey)
  },
  async presetCreate(payload: PresetCreatePayload): Promise<PresetItem> {
    if (useMock) return (await mock()).mockPresetCreate(payload)
    return presetsApi.create(payload)
  },
  async presetUpdate(id: number, payload: PresetUpdatePayload): Promise<PresetItem> {
    if (useMock) return (await mock()).mockPresetUpdate(id, payload)
    return presetsApi.update(id, payload)
  },
  async presetDelete(id: number): Promise<void> {
    if (useMock) return (await mock()).mockPresetDelete(id)
    return presetsApi.remove(id)
  },
}
