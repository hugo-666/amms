// Shared menu tree for sidebar / header / dual-column layouts and command search.
// icon uses globally registered Lucide icon names resolved by <component :is>.
// title is an English fallback; i18nKey takes precedence when available.
// module links a node (usually a group) to a feature module; disabled modules hide the node.
// permissions lists the permission codes (any-of) required to see the node; keep them in
// sync with the route meta.permissions of the same path.

import { PERMISSIONS } from '@/config/permissions'
import { MODULE_KEYS } from '@/modules'

export interface MenuNode {
  /** Unique group identifier */
  key: string
  title: string
  /** Key under locales' menu namespace */
  i18nKey?: string
  icon: string
  /** Direct route for leaf nodes; empty for groups */
  path?: string
  /** Feature module that gates this node and its children */
  module?: string
  /** Any-of permission codes required to see this node */
  permissions?: string[]
  /** Extra search aliases (including pinyin initials) for command search */
  keywords?: string
  children?: MenuNode[]
}

export const MENU_NODES: MenuNode[] = [
  {
    key: 'workbench',
    title: 'Workbench',
    i18nKey: 'workbench',
    icon: 'LayoutDashboard',
    path: '/workbench',
    keywords: 'gzt workbench dashboard home',
  },
  {
    key: 'platform',
    title: 'Platform Console',
    i18nKey: 'platform',
    icon: 'Server',
    module: MODULE_KEYS.platformConsole,
    children: [
      { key: 'tenant', title: 'Tenants', i18nKey: 'tenant', icon: 'Building2', path: '/platform/tenant', permissions: [PERMISSIONS.platformTenantList], keywords: 'zhgl tenant' },
      { key: 'provisioning', title: 'Tenant Initialization', i18nKey: 'provisioning', icon: 'Rocket', path: '/platform/provisioning', permissions: [PERMISSIONS.platformProvisioningManage], keywords: 'csh initialization onboarding' },
      { key: 'moduleLicense', title: 'Module Licenses', i18nKey: 'license', icon: 'KeyRound', path: '/platform/license', permissions: [PERMISSIONS.platformLicenseList], keywords: 'mkqy module license' },
      { key: 'platformCompany', title: 'Company Structure', i18nKey: 'company', icon: 'Network', path: '/platform/company', permissions: [PERMISSIONS.platformCompanyList], keywords: 'gszz company branch' },
    ],
  },
  {
    key: 'system',
    title: 'System',
    i18nKey: 'system',
    icon: 'Settings',
    module: MODULE_KEYS.systemManagement,
    children: [
      { key: 'user', title: 'User Management', i18nKey: 'user', icon: 'User', path: '/system/user', permissions: [PERMISSIONS.systemUserList], keywords: 'yhgl user management' },
      { key: 'role', title: 'Roles', i18nKey: 'role', icon: 'Shield', path: '/system/role', permissions: [PERMISSIONS.systemRoleList], keywords: 'jsgl role permission' },
      { key: 'menu', title: 'Menus', i18nKey: 'menu', icon: 'ListTree', path: '/system/menu', permissions: [PERMISSIONS.systemMenuUpdate], keywords: 'cdgl menu navigation' },
      { key: 'permission', title: 'Permissions', i18nKey: 'permission', icon: 'KeyRound', path: '/system/permission', permissions: [PERMISSIONS.systemPermissionList], keywords: 'qxgl permission auth' },
      { key: 'department', title: 'Departments', i18nKey: 'department', icon: 'Network', path: '/system/department', permissions: [PERMISSIONS.systemDepartmentList], keywords: 'bmgl department org' },
      { key: 'company', title: 'Company Settings', i18nKey: 'company', icon: 'Building2', path: '/system/company', permissions: [PERMISSIONS.systemCompanyList], keywords: 'gspz company tenant' },
      { key: 'dictionary', title: 'Dictionaries', i18nKey: 'dictionary', icon: 'BookOpen', path: '/system/dictionary', permissions: [PERMISSIONS.systemDictionaryList], keywords: 'zdgl dictionary dict' },
      { key: 'workflow', title: 'Workflows', i18nKey: 'workflow', icon: 'Workflow', path: '/system/workflow', permissions: [PERMISSIONS.systemWorkflowList], keywords: 'lcgl workflow process' },
      { key: 'job', title: 'Scheduled Tasks', i18nKey: 'job', icon: 'Timer', path: '/system/job', permissions: [PERMISSIONS.systemJobList], keywords: 'dsrw scheduler job task' },
      { key: 'page', title: 'Page Management', i18nKey: 'page', icon: 'LayoutGrid', path: '/system/page', permissions: [PERMISSIONS.systemPageDesign], keywords: 'ymgl page' },
      {
        key: 'log',
        title: 'System Logs',
        i18nKey: 'log',
        icon: 'ScrollText',
        keywords: 'xtrz log audit',
        children: [
          { key: 'loginLog', title: 'Login Logs', i18nKey: 'loginLog', icon: 'LogIn', path: '/system/log/login', permissions: [PERMISSIONS.systemLoginLogList], keywords: 'dlrz login log' },
          { key: 'operationLog', title: 'Operation Logs', i18nKey: 'operationLog', icon: 'ClipboardList', path: '/system/log/operation', permissions: [PERMISSIONS.systemOperationLogList], keywords: 'czrz operation log audit' },
        ],
      },
    ],
  },
  {
    key: 'market',
    title: 'Marketplace',
    i18nKey: 'market',
    icon: 'ShoppingCart',
    module: MODULE_KEYS.marketplace,
    children: [
      { key: 'moduhub', title: 'Module Hub', i18nKey: 'moduhub', icon: 'Package', path: '/project/moduhub', permissions: [PERMISSIONS.marketModuhubList], keywords: 'mkzx moduhub module' },
      { key: 'plughub', title: 'Plugin Hub', i18nKey: 'plughub', icon: 'Plug', path: '/project/plughub', permissions: [PERMISSIONS.marketPlughubList], keywords: 'cjsn plughub plugin' },
    ],
  },
  {
    key: 'about',
    title: 'About',
    i18nKey: 'about',
    icon: 'Info',
    path: '/about',
    module: MODULE_KEYS.aboutPage,
    keywords: 'gy about info',
  },
]

/** Collect all leaf routes for dead-link detection. */
export function collectMenuPaths(nodes: MenuNode[] = MENU_NODES): string[] {
  const paths: string[] = []
  for (const node of nodes) {
    if (node.path) paths.push(node.path)
    if (node.children) paths.push(...collectMenuPaths(node.children))
  }
  return paths
}

/** Find the immediate parent node containing a given route. */
export function findGroupByPath(path: string, nodes: MenuNode[] = MENU_NODES): MenuNode | null {
  for (const node of nodes) {
    if (node.path === path) return node
    if (node.children?.some((child) => child.path === path)) return node
    const nested = node.children && findGroupByPath(path, node.children)
    if (nested) return nested
  }
  return null
}

/** Return the full ancestor chain (root to leaf) for a route, used by breadcrumbs. */
export function findMenuTrail(path: string, nodes: MenuNode[] = MENU_NODES): MenuNode[] {
  for (const node of nodes) {
    if (node.path === path) return [node]
    if (node.children) {
      const nested = findMenuTrail(path, node.children)
      if (nested.length) return [node, ...nested]
    }
  }
  return []
}

/** Resolve the leaf menu icon for a route so tabs match the sidebar. */
export function findMenuIcon(path: string, nodes: MenuNode[] = MENU_NODES): string | null {
  const trail = findMenuTrail(path, nodes)
  return trail.length ? trail[trail.length - 1].icon : null
}

/**
 * Drop nodes whose module is disabled or whose permissions are missing; groups left
 * without children are removed too. Returns a new tree so MENU_NODES stays immutable.
 */
export function filterMenuNodes(
  nodes: MenuNode[] = MENU_NODES,
  isModuleEnabled: (moduleKey: string) => boolean = () => true,
  canAccess: (node: MenuNode) => boolean = () => true
): MenuNode[] {
  const result: MenuNode[] = []
  for (const node of nodes) {
    if (node.module && !isModuleEnabled(node.module)) continue
    if (!canAccess(node)) continue
    if (node.children) {
      const children = filterMenuNodes(node.children, isModuleEnabled, canAccess)
      if (!children.length) continue
      result.push({ ...node, children })
    } else {
      result.push(node)
    }
  }
  return result
}
