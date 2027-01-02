// Development-only page configuration mock. Loaded lazily only when
// `DEV && VITE_AUTH_MODE === 'mock'`; production builds never include this module.
// Seed mirrors backend Flyway V4__page_schema.sql and persists to localStorage.
import { ApiError } from '@/utils/request'
import { grantMockPermission } from '@/services/roles/mock-roles'
import type {
  ComponentSavePayload,
  MenuCreatePayload,
  MenuNode,
  MenuUpdatePayload,
  ModuleComponentItem,
  ModuleItem,
  ModuleSavePayload,
  PageItem,
  PageVersionItem,
  PresetCreatePayload,
  PresetItem,
  PresetUpdatePayload,
  SubscriptionPayload,
} from '@/types/page-config'

const STORAGE_KEY = 'amms-mock-page-config'

/**
 * Bump when the seed data shape changes (e.g. V10 button nodes). Caches written
 * by older releases are rebuilt: builtin menus/pages/presets come from the
 * current seed, user-created entries and versions are preserved as-is.
 */
const STORAGE_VERSION = 4
const TENANT_CODE = 'macau-skylink'
const PLATFORM_CODE = 'platform'
const CODE_PATTERN = /^[a-z][a-z0-9_-]{1,31}$/

// Seed mirrors backend Flyway V4/V8/V10: menus (M/C) plus F button nodes whose
// permission codes form the single RBAC resource tree (sys_menu.menu_type).
type SeedMenu = [
  number, number | null, string, string, string | null, string | null,
  string, string | null, string | null, string, number, 'M' | 'C' | 'F',
]

const SEED_MENUS: SeedMenu[] = [
  [1, null, 'workbench', 'Workbench', 'workbench', 'LayoutDashboard', '/workbench', null, null, 'gzt workbench dashboard home', 1, 'C'],
  [2, null, 'system', 'System', 'system', 'Settings', '', 'systemManagement', null, '', 2, 'M'],
  [3, 2, 'user', 'User Management', 'user', 'User', '/system/user', null, 'system:user:list', 'yhgl user management', 1, 'C'],
  [4, 2, 'role', 'Roles', 'role', 'Shield', '/system/role', null, 'system:role:list', 'jsgl role permission', 2, 'C'],
  [5, 2, 'menu', 'Menus', 'menu', 'ListTree', '/system/menu', null, 'system:menu:update', 'cdgl menu navigation', 3, 'C'],
  [19, 2, 'permission', 'Permissions', 'permission', 'KeyRound', '/system/permission', null, 'system:permission:list', 'qxgl permission auth', 4, 'C'],
  [6, 2, 'department', 'Departments', 'department', 'Network', '/system/department', null, 'system:department:list', 'bmgl department org', 5, 'C'],
  [7, 2, 'company', 'Company Settings', 'company', 'Building2', '/system/company', null, 'system:company:list', 'gspz company tenant', 6, 'C'],
  [8, 2, 'dictionary', 'Dictionaries', 'dictionary', 'BookOpen', '/system/dictionary', null, 'system:dictionary:list', 'zdgl dictionary dict', 7, 'C'],
  [9, 2, 'workflow', 'Workflows', 'workflow', 'Workflow', '/system/workflow', null, 'system:workflow:list', 'lcgl workflow process', 8, 'C'],
  [10, 2, 'job', 'Scheduled Tasks', 'job', 'Timer', '/system/job', null, 'system:job:list', 'dsrw scheduler job task', 9, 'C'],
  [11, 2, 'page', 'Page Management', 'page', 'LayoutGrid', '/system/page', null, 'system:page:design', 'ymgl page', 10, 'C'],
  [12, 2, 'log', 'System Logs', 'log', 'ScrollText', '', null, null, 'xtrz log audit', 11, 'M'],
  [13, 12, 'loginLog', 'Login Logs', 'loginLog', 'LogIn', '/system/log/login', null, 'system:log:login:list', 'dlrz login log', 1, 'C'],
  [14, 12, 'operationLog', 'Operation Logs', 'operationLog', 'ClipboardList', '/system/log/operation', null, 'system:log:operation:list', 'czrz operation log audit', 2, 'C'],
  [15, null, 'market', 'Marketplace', 'market', 'ShoppingCart', '', 'marketplace', null, '', 3, 'M'],
  [16, 15, 'moduhub', 'Module Hub', 'moduhub', 'Package', '/project/moduhub', null, 'market:moduhub:list', 'mkzx moduhub module', 1, 'C'],
  [17, 15, 'plughub', 'Plugin Hub', 'plughub', 'Plug', '/project/plughub', null, 'market:plughub:list', 'cjsn plughub plugin', 2, 'C'],
  [18, null, 'about', 'About', 'about', 'Info', '/about', 'aboutPage', null, 'gy about info', 4, 'C'],
  // V10 按钮节点（F）：权限码挂在宿主菜单之下；尚无宿主页面的码归入隐藏目录 reserved。
  [20, 3, 'btn-system-user-create', 'System user create', null, null, '', null, 'system:user:create', '', 1, 'F'],
  [21, 3, 'btn-system-user-update', 'System user update', null, null, '', null, 'system:user:update', '', 2, 'F'],
  [22, 3, 'btn-system-user-delete', 'System user delete', null, null, '', null, 'system:user:delete', '', 3, 'F'],
  [23, 4, 'btn-system-role-create', 'System role create', null, null, '', null, 'system:role:create', '', 1, 'F'],
  [24, 4, 'btn-system-role-update', 'System role update', null, null, '', null, 'system:role:update', '', 2, 'F'],
  [25, 4, 'btn-system-role-delete', 'System role delete', null, null, '', null, 'system:role:delete', '', 3, 'F'],
  [26, 5, 'btn-system-menu-list', 'System menu list', null, null, '', null, 'system:menu:list', '', 1, 'F'],
  [27, 5, 'btn-system-menu-create', 'System menu create', null, null, '', null, 'system:menu:create', '', 2, 'F'],
  [28, 5, 'btn-system-menu-delete', 'System menu delete', null, null, '', null, 'system:menu:delete', '', 3, 'F'],
  [29, 11, 'btn-system-page-list', 'System page list', null, null, '', null, 'system:page:list', '', 1, 'F'],
  [30, 11, 'btn-system-page-publish', 'System page publish', null, null, '', null, 'system:page:publish', '', 2, 'F'],
  [31, 11, 'btn-widget-preset-manage', 'Widget preset manage', null, null, '', null, 'widget:preset:manage', '', 3, 'F'],
  [32, 11, 'btn-system-data-query-manage', 'System data query manage', null, null, '', null, 'system:data-query:manage', '', 4, 'F'],
  [33, 16, 'btn-market-module-manage', 'Market module builder manage', null, null, '', null, 'market:module:manage', '', 1, 'F'],
  [34, 16, 'btn-market-module-subscribe', 'Market module subscribe', null, null, '', null, 'market:module:subscribe', '', 2, 'F'],
  [35, 6, 'btn-system-department-create', 'System department create', null, null, '', null, 'system:department:create', '', 1, 'F'],
  [36, 6, 'btn-system-department-update', 'System department update', null, null, '', null, 'system:department:update', '', 2, 'F'],
  [37, 6, 'btn-system-department-delete', 'System department delete', null, null, '', null, 'system:department:delete', '', 3, 'F'],
  [42, null, 'reserved', 'Reserved Permissions', 'reserved', 'Archive', '', null, null, '', 99, 'M'],
  [43, 42, 'btn-maintenance-workorder-list', 'Maintenance work order list', null, null, '', null, 'maintenance:workorder:list', '', 1, 'F'],
  [44, 42, 'btn-maintenance-approval-list', 'Maintenance approval list', null, null, '', null, 'maintenance:approval:list', '', 2, 'F'],
  [45, 42, 'btn-mro-release-list', 'MRO release record list', null, null, '', null, 'mro:release:list', '', 3, 'F'],
  [46, 42, 'btn-mro-stock-list', 'MRO stock inquiry', null, null, '', null, 'mro:stock:list', '', 4, 'F'],
]

// V11 平台管理（Platform Console）：独立平台租户，仅平台管理员可见，与租户菜单完全隔离。
const PLATFORM_SEED_MENUS: SeedMenu[] = [
  [60, null, 'workbench', 'Workbench', 'workbench', 'LayoutDashboard', '/workbench', null, null, 'gzt workbench dashboard home', 1, 'C'],
  [61, null, 'platform', 'Platform Console', 'platform', 'Server', '', 'platformConsole', null, 'ptgl platform console', 2, 'M'],
  [62, 61, 'tenant', 'Tenants', 'tenant', 'Building2', '/platform/tenant', null, 'platform:tenant:list', 'zhgl tenant', 1, 'C'],
  [63, 61, 'provisioning', 'Tenant Initialization', 'provisioning', 'Rocket', '/platform/provisioning', null, 'platform:provisioning:manage', 'csh initialization onboarding', 2, 'C'],
  [64, 62, 'btn-platform-tenant-create', 'Platform tenant create', null, null, '', null, 'platform:tenant:create', '', 1, 'F'],
  [65, 62, 'btn-platform-tenant-update', 'Platform tenant update', null, null, '', null, 'platform:tenant:update', '', 2, 'F'],
  [66, 62, 'btn-platform-tenant-delete', 'Platform tenant delete', null, null, '', null, 'platform:tenant:delete', '', 3, 'F'],
  [67, 63, 'btn-platform-provisioning-execute', 'Platform provisioning execute', null, null, '', null, 'platform:provisioning:execute', '', 1, 'F'],
  // V12 平台许可与公司组织
  [68, 61, 'license', 'Module Licenses', 'license', 'KeyRound', '/platform/license', null, 'platform:license:list', 'mkqy module license', 3, 'C'],
  [69, 61, 'company', 'Company Structure', 'company', 'Network', '/platform/company', null, 'platform:company:list', 'gszz company branch', 4, 'C'],
  [70, 68, 'btn-platform-license-manage', 'Platform license manage', null, null, '', null, 'platform:license:manage', '', 1, 'F'],
  [71, 69, 'btn-platform-company-create', 'Platform company create', null, null, '', null, 'platform:company:create', '', 1, 'F'],
  [72, 69, 'btn-platform-company-update', 'Platform company update', null, null, '', null, 'platform:company:update', '', 2, 'F'],
  [73, 69, 'btn-platform-company-delete', 'Platform company delete', null, null, '', null, 'platform:company:delete', '', 3, 'F'],
]

const ALL_SEED_MENUS: Array<[string, SeedMenu]> = [
  ...SEED_MENUS.map((entry): [string, SeedMenu] => [TENANT_CODE, entry]),
  ...PLATFORM_SEED_MENUS.map((entry): [string, SeedMenu] => [PLATFORM_CODE, entry]),
]

/** Resolve the mock tenant plane from the signed-in account's tenant scope. */
function activeMockTenant(): string {
  try {
    const explicit = localStorage.getItem('amms-mock-tenant')
    if (explicit) return explicit
    const username = localStorage.getItem('amms-mock-user')
    const raw = localStorage.getItem('amms-mock-users')
    if (!username || !raw) return TENANT_CODE
    const users = JSON.parse(raw) as Array<{ username: string; tenantId?: string; roleCodes?: string[] }>
    const account = users.find((user) => user.username === username)
    return account?.tenantId || (account?.roleCodes?.includes('platform_admin') ? PLATFORM_CODE : TENANT_CODE)
  } catch {
    return TENANT_CODE
  }
}

function scopeOf(menu: MenuNode): string {
  return menu.tenantId || TENANT_CODE
}

const TABLE_PRESETS: Array<[string, string]> = [
  ['Standard Table', '{"showToolbar":true,"showIndex":true,"showSelection":false,"sortable":false,"filterable":false,"editable":false,"fixable":false,"useSearch":false,"importable":false,"exportable":true,"showClearFilter":false,"refreshable":true,"fullscreenable":true,"showColumnSettings":true,"bordered":true,"striped":true,"segmented":true,"paginate":true,"showTotal":true,"showPageSize":true,"pageSize":10,"columns":[]}'],
  ['Editable Data Table', '{"showToolbar":true,"showIndex":true,"showSelection":true,"sortable":true,"filterable":true,"editable":true,"fixable":true,"useSearch":false,"importable":true,"exportable":true,"showClearFilter":true,"refreshable":true,"fullscreenable":true,"showColumnSettings":true,"bordered":true,"striped":true,"segmented":true,"paginate":true,"showTotal":true,"showPageSize":true,"pageSize":10,"columns":[]}'],
  ['Compact Readonly Table', '{"showToolbar":false,"showIndex":false,"showSelection":false,"sortable":false,"filterable":false,"editable":false,"fixable":false,"useSearch":false,"importable":false,"exportable":false,"showClearFilter":false,"refreshable":false,"fullscreenable":false,"showColumnSettings":false,"bordered":true,"striped":false,"segmented":false,"paginate":false,"showTotal":false,"showPageSize":false,"pageSize":10,"columns":[]}'],
]

const tableLayout = (rulesJson: string): string =>
  JSON.stringify({ items: [{ key: 'table', rules: JSON.parse(rulesJson) }] })

const MODULE_SEED: ModuleItem[] = [
  {
    id: 1, code: 'maintenance', name: 'Maintenance Management',
    description: 'Work orders and approval workflows for aircraft maintenance',
    icon: 'Wrench', category: 'Maintenance', version: 1, status: 'published',
    subscribed: false, selectedComponentIds: [],
    components: [
      {
        id: 1, moduleId: 1, code: 'work_order_list', name: 'Work Order List',
        pageCode: 'work_order_list', icon: 'ClipboardList', permission: 'maintenance:workorder:list',
        layoutJson: tableLayout(TABLE_PRESETS[1][1]), sort: 1,
      },
      {
        id: 2, moduleId: 1, code: 'work_order_approval', name: 'Work Order Approval',
        pageCode: 'work_order_approval', icon: 'Workflow', permission: 'maintenance:approval:list',
        layoutJson: tableLayout(TABLE_PRESETS[0][1]), sort: 2,
      },
    ],
  },
  {
    id: 2, code: 'mro_release', name: 'MRO & Release Control',
    description: 'Release records and spare parts inquiry for MRO operations',
    icon: 'ShieldCheck', category: 'Engineering', version: 1, status: 'published',
    subscribed: false, selectedComponentIds: [],
    components: [
      {
        id: 3, moduleId: 2, code: 'release_record', name: 'Release Records',
        pageCode: 'release_record', icon: 'ShieldCheck', permission: 'mro:release:list',
        layoutJson: tableLayout(TABLE_PRESETS[0][1]), sort: 1,
      },
      {
        id: 4, moduleId: 2, code: 'stock_inquiry', name: 'Stock Inquiry',
        pageCode: 'stock_inquiry', icon: 'Package', permission: 'mro:stock:list',
        layoutJson: tableLayout(TABLE_PRESETS[2][1]), sort: 2,
      },
    ],
  },
]

interface MockState {
  version?: number
  menus: MenuNode[]
  pages: PageItem[]
  presets: PresetItem[]
  versions: PageVersionItem[]
  modules: ModuleItem[]
  seq: number
}

function seedMenuNode(
  tenantId: string,
  [id, parentId, code, name, i18nKey, icon, path, module, permission, keywords, sort, menuType]: SeedMenu,
): MenuNode {
  return {
    tenantId, id, parentId, code, name, i18nKey, icon, path, module, permission,
    keywords, sort,
    // 按钮（F）与隐藏预留目录不进入导航树
    visible: menuType === 'F' || code === 'reserved' ? 0 : 1,
    menuType,
    builtin: true, pageId: path ? id : null,
    source: 'manual', children: null,
  }
}

function seedPage(menu: MenuNode): PageItem {
  return {
    tenantId: scopeOf(menu),
    id: menu.id,
    code: menu.code,
    name: menu.name,
    renderMode: 'static',
    layoutJson: null,
    version: 1,
    status: 'published',
    publishedLayoutJson: null,
    publishedVersion: 1,
    permission: menu.permission,
    menuId: menu.id,
    builtin: true,
    source: 'manual',
  }
}

function seed(): MockState {
  const menus: MenuNode[] = ALL_SEED_MENUS.map(([tenantId, entry]) => seedMenuNode(tenantId, entry))
  const pages: PageItem[] = menus.filter((menu) => menu.path).map(seedPage)
  const presets: PresetItem[] = TABLE_PRESETS.map(([name, configJson], index) => ({
    id: index + 1,
    pluginKey: 'table',
    name,
    configJson,
    queryId: null,
    builtin: true,
    sort: index + 1,
  }))
  return { version: STORAGE_VERSION, menus, pages, presets, versions: [], modules: clone(MODULE_SEED), seq: 100 }
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function fail(message: string, code: number, status: number): never {
  throw new ApiError(message, { code, status })
}

function load(): MockState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as MockState
      if (Array.isArray(parsed.menus) && Array.isArray(parsed.pages) && Array.isArray(parsed.presets)) {
        // Older releases may have written builtin entries with a different shape
        // (missing menuType, wrong visible): rebuild them from the current seed.
        const state = parsed.version === STORAGE_VERSION ? parsed : migrate(parsed)
        // Merge built-in menus/pages introduced by later releases into stale storage
        // (without overwriting user edits to existing entries).
        let changed = false
        for (const [tenantId, entry] of ALL_SEED_MENUS) {
          const [, parentId, code, , , , , , , , sort] = entry
          if (state.menus.some((menu) => scopeOf(menu) === tenantId && menu.code === code)) continue
          // Siblings that still carry the pre-release sort numbering (seed sort - 1)
          // make room for the newly inserted menu.
          for (const [, sibling] of ALL_SEED_MENUS) {
            if (sibling[1] !== parentId || sibling[2] === code || sibling[10] <= sort) continue
            const existing = state.menus.find((menu) => scopeOf(menu) === tenantId && menu.code === sibling[2] && menu.builtin)
            if (existing && existing.sort === sibling[10] - 1) existing.sort = sibling[10]
          }
          const menu = seedMenuNode(tenantId, entry)
          state.menus.push(menu)
          if (menu.path && !state.pages.some((page) => page.code === code)) state.pages.push(seedPage(menu))
          changed = true
        }
        if (changed) save(state)
        return state
      }
    }
  } catch {
    // Corrupted storage: reseed below.
  }
  const state = seed()
  save(state)
  return state
}

/**
 * Cache written by an older release: rebuild builtin menus/pages/presets from
 * the current seed and keep only user-created entries, versions and modules.
 */
function migrate(old: MockState): MockState {
  const fresh = seed()
  const state: MockState = {
    version: STORAGE_VERSION,
    menus: [...fresh.menus, ...old.menus.filter((menu) => !menu.builtin)],
    pages: [...fresh.pages, ...old.pages.filter((page) => !page.builtin)],
    presets: [...fresh.presets, ...old.presets.filter((preset) => !preset.builtin)],
    versions: Array.isArray(old.versions) ? old.versions : [],
    modules: Array.isArray(old.modules) && old.modules.length ? old.modules : clone(MODULE_SEED),
    seq: old.seq ?? 100,
  }
  save(state)
  return state
}

function save(state: MockState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function buildTree(menus: MenuNode[]): MenuNode[] {
  const byParent = new Map<number, MenuNode[]>()
  for (const menu of menus) {
    const key = menu.parentId ?? 0
    byParent.set(key, [...(byParent.get(key) ?? []), { ...menu, children: null }])
  }
  const attach = (parentId: number): MenuNode[] => {
    const nodes = byParent.get(parentId) ?? []
    return nodes
      .sort((a, b) => a.sort - b.sort || a.id - b.id)
      .map((node) => {
        const children = attach(node.id)
        return children.length ? { ...node, children } : node
      })
  }
  return attach(0)
}

function nextId(state: MockState): number {
  state.seq += 1
  return state.seq
}

export async function mockMenuTree(): Promise<MenuNode[]> {
  const tenant = activeMockTenant()
  return clone(buildTree(load().menus.filter((menu) =>
    scopeOf(menu) === tenant && menu.visible === 1 && menu.menuType !== 'F')))
}

export async function mockMenuAll(): Promise<MenuNode[]> {
  const tenant = activeMockTenant()
  return clone(buildTree(load().menus.filter((menu) => scopeOf(menu) === tenant)))
}

export async function mockMenuCreate(payload: MenuCreatePayload): Promise<MenuNode> {
  const state = load()
  const tenant = activeMockTenant()
  const menus = state.menus.filter((menu) => scopeOf(menu) === tenant)
  const code = payload.code?.trim() ?? ''
  const name = payload.name?.trim() ?? ''
  if (!CODE_PATTERN.test(code) || !name) fail('Invalid menu code or name', 42010, 400)
  if (menus.some((menu) => menu.code === code)) fail('Menu code already exists', 42002, 409)
  if (payload.parentId != null && !menus.some((menu) => menu.id === payload.parentId)) {
    fail('Parent menu not found', 42001, 404)
  }
  const id = nextId(state)
  const path = `/p/${code}`
  const page: PageItem = {
    tenantId: tenant,
    id, code, name, renderMode: 'placeholder', layoutJson: null,
    version: 0, status: 'draft', publishedLayoutJson: null, publishedVersion: 0,
    permission: payload.permission || null, menuId: id, builtin: false,
  }
  state.pages.push(page)
  const menu: MenuNode = {
    tenantId: tenant,
    id, parentId: payload.parentId ?? null, code, name,
    i18nKey: payload.i18nKey || null, icon: payload.icon || null, path,
    module: null, permission: payload.permission || null, keywords: payload.keywords || null,
    sort: payload.sort ?? 0, visible: payload.visible ?? 1, builtin: false, pageId: id,
    source: 'manual', children: null,
  }
  state.menus.push(menu)
  save(state)
  return clone(menu)
}

export async function mockMenuUpdate(id: number, payload: MenuUpdatePayload): Promise<MenuNode> {
  const state = load()
  const tenant = activeMockTenant()
  const menu = state.menus.find((item) => item.id === id && scopeOf(item) === tenant)
  if (!menu) fail('Menu not found', 42001, 404)
  if (menu.source === 'module') fail('Module-generated menu is managed by subscription', 43011, 409)
  const name = payload.name?.trim() ?? ''
  if (!name) fail('Invalid menu name', 400, 400)
  if (!menu.builtin) {
    menu.path = payload.path || menu.path
    menu.module = payload.module || null
    if (payload.parentId != null && payload.parentId !== id) {
      menu.parentId = payload.parentId
    }
  } else if (payload.path && payload.path !== menu.path) {
    fail('Built-in menu path cannot be changed', 42003, 409)
  }
  menu.name = name
  menu.permission = payload.permission || null
  menu.icon = payload.icon || null
  menu.i18nKey = payload.i18nKey || null
  menu.keywords = payload.keywords || null
  if (payload.sort != null) menu.sort = payload.sort
  if (payload.visible != null) menu.visible = payload.visible
  const page = state.pages.find((item) => item.id === menu.pageId)
  if (page) {
    page.name = menu.name
    page.permission = menu.permission
  }
  save(state)
  return clone(menu)
}

export async function mockMenuDelete(id: number): Promise<void> {
  const state = load()
  const tenant = activeMockTenant()
  const menus = state.menus.filter((item) => scopeOf(item) === tenant)
  const menu = menus.find((item) => item.id === id)
  if (!menu) fail('Menu not found', 42001, 404)
  if (menu.builtin) fail('Built-in menu cannot be deleted', 42003, 409)
  if (menu.source === 'module') fail('Module-generated menu is removed by unsubscribe', 43011, 409)
  if (menus.some((item) => item.parentId === id)) fail('Menu still has child nodes', 42011, 409)
  state.pages = state.pages.filter((page) => page.id !== menu.pageId)
  state.menus = state.menus.filter((item) => item.id !== id)
  save(state)
}

export async function mockPageList(): Promise<PageItem[]> {
  const tenant = activeMockTenant()
  return clone(load().pages.filter((page) => !page.tenantId || page.tenantId === tenant))
}

export async function mockPageGet(id: number): Promise<PageItem> {
  const tenant = activeMockTenant()
  const page = load().pages.find((item) => item.id === id && (!item.tenantId || item.tenantId === tenant))
  if (!page) fail('Page not found', 42004, 404)
  return clone(page)
}

function parseLayout(json: string): void {
  try {
    const parsed = JSON.parse(json) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      fail('Layout must be a JSON object', 42010, 400)
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
    fail('Invalid layout JSON', 42010, 400)
  }
}

export async function mockPageSaveDraft(id: number, layoutJson: string, changeNote?: string): Promise<PageItem> {
  const state = load()
  const page = state.pages.find((item) => item.id === id)
  if (!page) fail('Page not found', 42004, 404)
  if (page.builtin) fail('Built-in static page cannot be edited', 42006, 409)
  parseLayout(layoutJson)
  page.layoutJson = layoutJson
  page.version += 1
  page.renderMode = 'schema'
  void changeNote
  save(state)
  return clone(page)
}

export async function mockPagePublish(id: number, changeNote?: string): Promise<PageItem> {
  const state = load()
  const page = state.pages.find((item) => item.id === id)
  if (!page) fail('Page not found', 42004, 404)
  if (page.builtin) fail('Built-in static page cannot be edited', 42006, 409)
  if (!page.layoutJson) fail('No draft layout to publish', 42010, 400)
  parseLayout(page.layoutJson)
  page.version = Math.max(1, page.version)
  page.status = 'published'
  page.publishedLayoutJson = page.layoutJson
  page.publishedVersion = page.version
  state.versions.unshift({
    id: nextId(state), pageId: id, version: page.version,
    layoutJson: page.layoutJson, status: 'published',
    operator: 'itops', changeNote: changeNote || null, createdAt: new Date().toISOString(),
  })
  save(state)
  return clone(page)
}

export async function mockPageRollback(id: number, version: number): Promise<PageItem> {
  const state = load()
  const page = state.pages.find((item) => item.id === id)
  if (!page) fail('Page not found', 42004, 404)
  if (page.builtin) fail('Built-in static page cannot be edited', 42006, 409)
  const target = state.versions.find((item) => item.pageId === id && item.version === version)
  if (!target) fail('Page version not found', 42004, 404)
  page.version += 1
  page.layoutJson = target.layoutJson
  page.publishedLayoutJson = target.layoutJson
  page.publishedVersion = page.version
  page.status = 'published'
  state.versions.unshift({
    id: nextId(state), pageId: id, version: page.version,
    layoutJson: target.layoutJson, status: 'rolled_back',
    operator: 'itops', changeNote: `Rollback to version ${version}`,
    createdAt: new Date().toISOString(),
  })
  save(state)
  return clone(page)
}

export async function mockPageVersions(id: number): Promise<PageVersionItem[]> {
  return clone(load().versions.filter((item) => item.pageId === id).sort((a, b) => b.version - a.version))
}

export async function mockPageRuntime(code: string): Promise<PageItem> {
  const state = load()
  const page = state.pages.find((item) => item.code === code)
  if (!page || page.status !== 'published' || !page.publishedLayoutJson) {
    fail('Published page not found: ' + code, 42007, 404)
  }
  return clone({ ...page, layoutJson: page.publishedLayoutJson })
}

export async function mockPresetList(pluginKey?: string): Promise<PresetItem[]> {
  const presets = load().presets.filter((item) => !pluginKey || item.pluginKey === pluginKey)
  return clone(presets.sort((a, b) => a.sort - b.sort || a.id - b.id))
}

export async function mockPresetCreate(payload: PresetCreatePayload): Promise<PresetItem> {
  const state = load()
  const key = payload.pluginKey?.trim() ?? ''
  const name = payload.name?.trim() ?? ''
  if (!key || !name) fail('Invalid plugin key or preset name', 42010, 400)
  parseLayout(payload.configJson)
  if (state.presets.some((item) => item.pluginKey === key && item.name === name)) {
    fail('Preset name already exists', 42012, 409)
  }
  const preset: PresetItem = {
    id: nextId(state), pluginKey: key, name, configJson: payload.configJson,
    queryId: null, builtin: false, sort: payload.sort ?? 0,
  }
  state.presets.push(preset)
  save(state)
  return clone(preset)
}

export async function mockPresetUpdate(id: number, payload: PresetUpdatePayload): Promise<PresetItem> {
  const state = load()
  const preset = state.presets.find((item) => item.id === id)
  if (!preset) fail('Preset not found', 42008, 404)
  if (preset.builtin) fail('Built-in preset cannot be modified', 42009, 409)
  parseLayout(payload.configJson)
  preset.name = payload.name.trim()
  preset.configJson = payload.configJson
  if (payload.sort != null) preset.sort = payload.sort
  save(state)
  return clone(preset)
}

export async function mockPresetDelete(id: number): Promise<void> {
  const state = load()
  const preset = state.presets.find((item) => item.id === id)
  if (!preset) fail('Preset not found', 42008, 404)
  if (preset.builtin) fail('Built-in preset cannot be deleted', 42009, 409)
  state.presets = state.presets.filter((item) => item.id !== id)
  save(state)
}

function parseRules(json: string): void {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    fail('Invalid layout JSON', 43012, 400)
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    fail('Layout must be a JSON object', 43012, 400)
  }
}

export async function mockModuleList(): Promise<ModuleItem[]> {
  return clone(load().modules)
}

export async function mockModuleCreate(payload: ModuleSavePayload): Promise<ModuleItem> {
  const state = load()
  const code = payload.code?.trim() ?? ''
  const name = payload.name?.trim() ?? ''
  if (!CODE_PATTERN.test(code) || !name) fail('Invalid module code or name', 43012, 400)
  if (state.modules.some((item) => item.code === code)) fail('Module code already exists', 43002, 409)
  const created: ModuleItem = {
    id: nextId(state), code, name, description: payload.description || null,
    icon: payload.icon || null, category: payload.category || null,
    version: 0, status: 'draft', subscribed: false, selectedComponentIds: [], components: [],
  }
  state.modules.push(created)
  save(state)
  return clone(created)
}

export async function mockModuleUpdate(id: number, payload: ModuleSavePayload): Promise<ModuleItem> {
  const state = load()
  const module = state.modules.find((item) => item.id === id)
  if (!module) fail('Module not found', 43001, 404)
  const code = payload.code?.trim() ?? ''
  const name = payload.name?.trim() ?? ''
  if (!CODE_PATTERN.test(code) || !name) fail('Invalid module code or name', 43012, 400)
  if (code !== module.code && state.modules.some((item) => item.code === code)) {
    fail('Module code already exists', 43002, 409)
  }
  module.code = code
  module.name = name
  module.description = payload.description || null
  module.icon = payload.icon || null
  module.category = payload.category || null
  save(state)
  return clone(module)
}

export async function mockModulePublish(id: number): Promise<ModuleItem> {
  const state = load()
  const module = state.modules.find((item) => item.id === id)
  if (!module) fail('Module not found', 43001, 404)
  if (!module.components.length) fail('Publish a module with at least one component', 43008, 409)
  module.version += 1
  module.status = 'published'
  save(state)
  return clone(module)
}

export async function mockModuleDelete(id: number): Promise<void> {
  const state = load()
  const module = state.modules.find((item) => item.id === id)
  if (!module) fail('Module not found', 43001, 404)
  if (module.subscribed) fail('Unsubscribe before deleting the module', 43004, 409)
  state.modules = state.modules.filter((item) => item.id !== id)
  save(state)
}

export async function mockComponentCreate(moduleId: number, payload: ComponentSavePayload): Promise<ModuleComponentItem> {
  const state = load()
  if (!state.modules.some((item) => item.id === moduleId)) fail('Module not found', 43001, 404)
  const code = payload.code?.trim() ?? ''
  const pageCode = payload.pageCode?.trim() ?? ''
  const name = payload.name?.trim() ?? ''
  if (!CODE_PATTERN.test(code) || !CODE_PATTERN.test(pageCode) || !name) {
    fail('Invalid component code or name', 43012, 400)
  }
  parseRules(payload.layoutJson)
  if (state.modules.some((m) => m.components.some((c) => c.code === code))) {
    fail('Component code already exists', 43006, 409)
  }
  if (state.modules.some((m) => m.components.some((c) => c.pageCode === pageCode))) {
    fail('Page code already exists', 43007, 409)
  }
  const created: ModuleComponentItem = {
    id: nextId(state), moduleId, code, name, pageCode,
    icon: payload.icon || null, permission: payload.permission || null,
    layoutJson: payload.layoutJson, sort: payload.sort ?? 0,
  }
  state.modules.find((m) => m.id === moduleId)!.components.push(created)
  save(state)
  return clone(created)
}

export async function mockComponentUpdate(id: number, payload: ComponentSavePayload): Promise<ModuleComponentItem> {
  const state = load()
  const all = state.modules.flatMap((m) => m.components)
  const component = all.find((item) => item.id === id)
  if (!component) fail('Component not found', 43005, 404)
  const code = payload.code?.trim() ?? ''
  const pageCode = payload.pageCode?.trim() ?? ''
  const name = payload.name?.trim() ?? ''
  if (!CODE_PATTERN.test(code) || !CODE_PATTERN.test(pageCode) || !name) {
    fail('Invalid component code or name', 43012, 400)
  }
  parseRules(payload.layoutJson)
  if (all.some((c) => c.id !== id && c.code === code)) fail('Component code already exists', 43006, 409)
  if (all.some((c) => c.id !== id && c.pageCode === pageCode)) fail('Page code already exists', 43007, 409)
  component.code = code
  component.name = name
  component.pageCode = pageCode
  component.icon = payload.icon || null
  component.permission = payload.permission || null
  component.layoutJson = payload.layoutJson
  if (payload.sort != null) component.sort = payload.sort
  save(state)
  return clone(component)
}

export async function mockComponentDelete(id: number): Promise<void> {
  const state = load()
  if (state.modules.some((m) => m.selectedComponentIds.includes(id))) {
    fail('Component is selected by a subscription', 43009, 409)
  }
  for (const module of state.modules) {
    module.components = module.components.filter((c) => c.id !== id)
  }
  save(state)
}

function ensureModuleGroup(state: MockState, module: ModuleItem): MenuNode {
  const groupCode = `mod_${module.code}`
  let group = state.menus.find((m) => m.code === groupCode && scopeOf(m) === activeMockTenant())
  if (group) {
    if (group.source !== 'module') fail('Menu code already exists', 42002, 409)
    group.name = module.name
    group.icon = module.icon || null
    return group
  }
  group = {
    tenantId: activeMockTenant(),
    id: nextId(state), parentId: null, code: groupCode, name: module.name,
    i18nKey: null, icon: module.icon || null, path: '', module: null,
    permission: null, keywords: null, sort: 5, visible: 1, builtin: false,
    pageId: null, source: 'module', children: null,
  }
  state.menus.push(group)
  return group
}

function installMockComponent(state: MockState, module: ModuleItem, group: MenuNode,
  component: ModuleComponentItem): void {
  let page = state.pages.find((p) => p.code === component.pageCode)
  if (page) {
    if (page.source !== 'module') fail('Page code already exists', 43007, 409)
    page.layoutJson = component.layoutJson
    page.publishedLayoutJson = component.layoutJson
    page.name = component.name
    page.permission = component.permission || null
    page.status = 'published'
  } else {
    page = {
      id: nextId(state), code: component.pageCode, name: component.name,
      renderMode: 'schema', layoutJson: component.layoutJson, version: 1,
      status: 'published', publishedLayoutJson: component.layoutJson, publishedVersion: 1,
      permission: component.permission || null, menuId: null, builtin: false, source: 'module',
      tenantId: activeMockTenant(),
    }
    state.pages.push(page)
  }
  let menu = state.menus.find((m) => m.code === component.pageCode && scopeOf(m) === activeMockTenant())
  if (menu) {
    if (menu.source !== 'module') fail('Menu code already exists', 42002, 409)
    menu.parentId = group.id
    menu.pageId = page.id
  } else {
    menu = {
      tenantId: activeMockTenant(),
      id: nextId(state), parentId: group.id, code: component.pageCode, name: component.name,
      i18nKey: null, icon: component.icon || null, path: `/p/${component.pageCode}`,
      module: null, permission: component.permission || null, keywords: null,
      sort: component.sort, visible: 1, builtin: false, pageId: page.id,
      source: 'module', children: null,
    }
    state.menus.push(menu)
  }
  page.menuId = menu.id
  grantMockPermission(component.permission)
}

function removeMockComponent(state: MockState, component: ModuleComponentItem): void {
  const menu = state.menus.find((m) => m.code === component.pageCode && m.source === 'module'
    && scopeOf(m) === activeMockTenant())
  if (menu) {
    if (menu.pageId != null) state.pages = state.pages.filter((p) => p.id !== menu.pageId)
    state.menus = state.menus.filter((m) => m.id !== menu.id)
  }
}

export async function mockSubscribe(payload: SubscriptionPayload): Promise<void> {
  const state = load()
  const module = state.modules.find((m) => m.id === payload.moduleId)
  if (!module) fail('Module not found', 43001, 404)
  if (module.status !== 'published') fail('Module is not published', 43003, 409)
  const wanted = [...new Set(payload.componentIds)]
  const components = module.components.filter((c) => wanted.includes(c.id))
  if (!wanted.length || components.length !== wanted.length) {
    fail('Invalid component selection for this module', 43010, 400)
  }
  const group = ensureModuleGroup(state, module)
  for (const component of components) {
    if (!module.selectedComponentIds.includes(component.id)) {
      installMockComponent(state, module, group, component)
    }
  }
  for (const oldId of module.selectedComponentIds) {
    if (!wanted.includes(oldId)) {
      const component = state.modules.flatMap((m) => m.components).find((c) => c.id === oldId)
      if (component) removeMockComponent(state, component)
    }
  }
  module.subscribed = true
  module.selectedComponentIds = wanted
  save(state)
}

export async function mockUnsubscribe(moduleId: number): Promise<void> {
  const state = load()
  const module = state.modules.find((m) => m.id === moduleId)
  if (!module) fail('Module not found', 43001, 404)
  const groupCode = `mod_${module.code}`
  const group = state.menus.find((m) => m.code === groupCode && m.source === 'module'
    && scopeOf(m) === activeMockTenant())
  if (group) {
    state.menus = state.menus.filter((m) => m.id !== group.id)
  }
  for (const componentId of module.selectedComponentIds) {
    const component = state.modules.flatMap((m) => m.components).find((c) => c.id === componentId)
    if (component) removeMockComponent(state, component)
  }
  module.subscribed = false
  module.selectedComponentIds = []
  save(state)
}

/** Platform initialization: clone the built-in menu/page baseline into a new tenant. */
export async function mockProvisionMenus(tenantId: string): Promise<{ menus: number; pages: number }> {
  const state = load()
  const baselineMenus = state.menus.filter((menu) => scopeOf(menu) === TENANT_CODE && menu.builtin)
  const idMap = new Map<number, number>()
  let seq = state.seq
  let menus = 0
  for (const source of baselineMenus) {
    const existing = state.menus.find((menu) => scopeOf(menu) === tenantId && menu.code === source.code)
    if (existing) {
      idMap.set(source.id, existing.id)
      continue
    }
    seq += 1
    idMap.set(source.id, seq)
    state.menus.push({
      ...clone(source), tenantId, id: seq,
      parentId: source.parentId == null ? null : (idMap.get(source.parentId) ?? null),
      pageId: null,
    })
    menus += 1
  }
  const baselinePages = state.pages.filter((page) => page.tenantId === TENANT_CODE && page.builtin)
  let pages = 0
  for (const source of baselinePages) {
    if (state.pages.some((page) => page.tenantId === tenantId && page.code === source.code)) continue
    seq += 1
    const menuId = source.menuId == null ? null : (idMap.get(source.menuId) ?? null)
    state.pages.push({ ...clone(source), tenantId, id: seq, menuId })
    const menu = menuId == null ? null : state.menus.find((item) => item.id === menuId)
    if (menu) menu.pageId = seq
    pages += 1
  }
  state.seq = seq
  save(state)
  return { menus, pages }
}

/** Platform tenant deletion: remove its menus and pages from the mock store. */
export async function mockRemoveTenantMenus(tenantId: string): Promise<void> {
  const state = load()
  state.menus = state.menus.filter((menu) => scopeOf(menu) !== tenantId)
  state.pages = state.pages.filter((page) => page.tenantId !== tenantId)
  save(state)
}

/** Count baseline resources owned by a tenant (platform provisioning status). */
export async function mockTenantResourceCounts(tenantId: string): Promise<{ menus: number; pages: number }> {
  const state = load()
  return {
    menus: state.menus.filter((menu) => scopeOf(menu) === tenantId).length,
    pages: state.pages.filter((page) => page.tenantId === tenantId).length,
  }
}
