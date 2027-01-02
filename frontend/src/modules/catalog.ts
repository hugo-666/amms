// Feature module catalog: single source of truth for module keys, defaults and gating rules.
// A module can be switched off per user in personal settings; a backend policy can also force
// a module off or lock it on. Disabled modules are not loaded: routes are blocked before their
// lazy chunks are requested, menu entries are filtered out and lazy components stay unrendered.

export const MODULE_KEYS = {
  notificationCenter: 'notificationCenter',
  workbenchCards: 'workbenchCards',
  chartComponents: 'chartComponents',
  systemManagement: 'systemManagement',
  platformConsole: 'platformConsole',
  marketplace: 'marketplace',
  aboutPage: 'aboutPage',
  headerSearch: 'headerSearch',
  headerPreferences: 'headerPreferences',
  headerTheme: 'headerTheme',
  headerLocale: 'headerLocale',
  headerTimezone: 'headerTimezone',
  headerRole: 'headerRole',
  headerLogout: 'headerLogout',
} as const

export type ModuleKey = (typeof MODULE_KEYS)[keyof typeof MODULE_KEYS]

export interface ModuleDescriptor {
  key: ModuleKey
  /** i18n key under pref.modules */
  label: string
  /** i18n key under pref.modules */
  description: string
  defaultEnabled: boolean
  /** Experimental modules are displayed but cannot be enabled */
  experimental?: boolean
  /** Presentation group; header widgets are rendered with their placement control */
  group?: 'header'
  /** Route paths gated by this module; routes carry the same key in meta.module */
  routes?: string[]
}

export const MODULES: ModuleDescriptor[] = [
  {
    key: MODULE_KEYS.workbenchCards,
    label: 'pref.modules.workbenchCards.label',
    description: 'pref.modules.workbenchCards.description',
    defaultEnabled: true,
  },
  {
    key: MODULE_KEYS.chartComponents,
    label: 'pref.modules.chartComponents.label',
    description: 'pref.modules.chartComponents.description',
    defaultEnabled: false,
    experimental: true,
  },
  {
    key: MODULE_KEYS.systemManagement,
    label: 'pref.modules.systemManagement.label',
    description: 'pref.modules.systemManagement.description',
    defaultEnabled: true,
    routes: [
      '/system/user',
      '/system/role',
      '/system/menu',
      '/system/department',
      '/system/company',
      '/system/dictionary',
      '/system/workflow',
      '/system/job',
      '/system/page',
      '/system/log/login',
      '/system/log/operation',
    ],
  },
  {
    key: MODULE_KEYS.platformConsole,
    label: 'pref.modules.platformConsole.label',
    description: 'pref.modules.platformConsole.description',
    defaultEnabled: true,
    routes: ['/platform/tenant', '/platform/provisioning'],
  },
  {
    key: MODULE_KEYS.marketplace,
    label: 'pref.modules.marketplace.label',
    description: 'pref.modules.marketplace.description',
    defaultEnabled: true,
    routes: ['/project/moduhub', '/project/plughub'],
  },
  {
    key: MODULE_KEYS.aboutPage,
    label: 'pref.modules.aboutPage.label',
    description: 'pref.modules.aboutPage.description',
    defaultEnabled: true,
    routes: ['/about'],
  },
  // Header icon buttons: each widget is its own module so it can be switched off
  // per account and gated by backend policy without touching the header component.
  {
    key: MODULE_KEYS.notificationCenter,
    label: 'pref.modules.notificationCenter.label',
    description: 'pref.modules.notificationCenter.description',
    defaultEnabled: true,
    group: 'header',
  },
  {
    key: MODULE_KEYS.headerSearch,
    label: 'pref.modules.headerSearch.label',
    description: 'pref.modules.headerSearch.description',
    defaultEnabled: true,
    group: 'header',
  },
  {
    key: MODULE_KEYS.headerPreferences,
    label: 'pref.modules.headerPreferences.label',
    description: 'pref.modules.headerPreferences.description',
    defaultEnabled: true,
    group: 'header',
  },
  {
    key: MODULE_KEYS.headerTheme,
    label: 'pref.modules.headerTheme.label',
    description: 'pref.modules.headerTheme.description',
    defaultEnabled: true,
    group: 'header',
  },
  {
    key: MODULE_KEYS.headerLocale,
    label: 'pref.modules.headerLocale.label',
    description: 'pref.modules.headerLocale.description',
    defaultEnabled: true,
    group: 'header',
  },
  {
    key: MODULE_KEYS.headerTimezone,
    label: 'pref.modules.headerTimezone.label',
    description: 'pref.modules.headerTimezone.description',
    defaultEnabled: true,
    group: 'header',
  },
  {
    key: MODULE_KEYS.headerRole,
    label: 'pref.modules.headerRole.label',
    description: 'pref.modules.headerRole.description',
    defaultEnabled: true,
    group: 'header',
  },
  {
    key: MODULE_KEYS.headerLogout,
    label: 'pref.modules.headerLogout.label',
    description: 'pref.modules.headerLogout.description',
    defaultEnabled: false,
    group: 'header',
  },
]

/** Derive default enabled states from the module catalog. */
export function defaultModuleStates(): Record<string, boolean> {
  return Object.fromEntries(MODULES.map((m) => [m.key, m.defaultEnabled]))
}

/**
 * Platform module policy pushed by the backend.
 * - enabled=false: the module is unavailable for this user/platform and cannot be turned on locally.
 * - locked=true with enabled=true: the module is forced on and cannot be turned off locally.
 */
export interface ModulePolicyItem {
  enabled: boolean
  locked?: boolean
}

export type ModulePolicy = Record<string, ModulePolicyItem>

const findModule = (key: string): ModuleDescriptor | undefined =>
  MODULES.find((m) => m.key === key)

/**
 * Effective enabled state of a module: platform policy wins, then experimental flag,
 * then the user's preference (unknown keys stay enabled).
 */
export function resolveModuleEnabled(
  key: string,
  userModules: Record<string, boolean> = {},
  policy: ModulePolicy = {}
): boolean {
  const rule = policy[key]
  if (rule && rule.enabled === false) return false
  if (rule && rule.locked) return true
  const descriptor = findModule(key)
  if (descriptor?.experimental) return false
  return userModules[key] !== false
}

/** Whether the user may toggle a module in the extensions tab. */
export function isModuleEditable(key: string, policy: ModulePolicy = {}): boolean {
  const descriptor = findModule(key)
  if (!descriptor || descriptor.experimental) return false
  const rule = policy[key]
  if (rule && (rule.enabled === false || rule.locked)) return false
  return true
}

/** Resolve which module gates a route path. */
export function moduleForPath(path: string): ModuleKey | undefined {
  return MODULES.find((m) => m.routes?.includes(path))?.key
}
