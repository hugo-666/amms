import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { usePermissionStore } from '@/stores/permission'
import { usePreferencesStore } from '@/stores/preferences'
import { useModulesStore } from '@/stores/modules'
import { useRoleStore } from '@/stores/role'
import { useMenuStore } from '@/stores/menu'
import { MODULE_KEYS } from '@/modules'
import { PERMISSIONS } from '@/config/permissions'
import { isSafeRedirect } from '@/utils/redirect'
import { syncDocumentTitle } from './title'
import {
  DEFAULT_SCOPE,
  getSettingsRepository,
  getSettingsScope,
  setSettingsScope,
  userSettings,
} from '@/services/settings'

const Placeholder = () => import('@/views/placeholder/index.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/login/index.vue'),
      meta: { public: true, title: 'login.title' },
    },
    {
      path: '/',
      component: () => import('@/views/layout/index.vue'),
      children: [
        { path: '', redirect: '/workbench' },
        {
          path: 'workbench',
          name: 'Workbench',
          component: () => import('@/views/workbench/index.vue'),
          meta: { title: 'menu.workbench' },
        },
        {
          path: '403',
          name: 'Forbidden',
          component: () => import('@/views/error/Forbidden.vue'),
          meta: { title: 'error.forbiddenTitle' },
        },
        { path: 'platform/tenant', name: 'PlatformTenant', component: () => import('@/views/platform/tenant/index.vue'), meta: { title: 'menu.tenant', parent: 'menu.platform', module: MODULE_KEYS.platformConsole, permissions: [PERMISSIONS.platformTenantList] } },
        { path: 'platform/provisioning', name: 'PlatformProvisioning', component: () => import('@/views/platform/provisioning/index.vue'), meta: { title: 'menu.provisioning', parent: 'menu.platform', module: MODULE_KEYS.platformConsole, permissions: [PERMISSIONS.platformProvisioningManage] } },
        { path: 'platform/license', name: 'PlatformLicense', component: () => import('@/views/platform/license/index.vue'), meta: { title: 'menu.license', parent: 'menu.platform', module: MODULE_KEYS.platformConsole, permissions: [PERMISSIONS.platformLicenseList] } },
        { path: 'platform/company', name: 'PlatformCompany', component: () => import('@/views/platform/company/index.vue'), meta: { title: 'menu.company', parent: 'menu.platform', module: MODULE_KEYS.platformConsole, permissions: [PERMISSIONS.platformCompanyList] } },
        { path: 'system/user', name: 'SystemUser', component: () => import('@/views/system/user/index.vue'), meta: { title: 'menu.user', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemUserList] } },
        { path: 'system/role', name: 'SystemRole', component: () => import('@/views/system/role/index.vue'), meta: { title: 'menu.role', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemRoleList] } },
        { path: 'system/menu', name: 'SystemMenu', component: () => import('@/views/system/menu/index.vue'), meta: { title: 'menu.menu', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemMenuUpdate] } },
        { path: 'system/permission', name: 'SystemPermission', component: () => import('@/views/system/permission/index.vue'), meta: { title: 'menu.permission', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemPermissionList] } },
        { path: 'system/department', name: 'SystemDepartment', component: () => import('@/views/system/department/index.vue'), meta: { title: 'menu.department', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemDepartmentList] } },
        { path: 'system/company', name: 'SystemCompany', component: Placeholder, meta: { title: 'menu.company', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemCompanyList] } },
        { path: 'system/dictionary', name: 'SystemDictionary', component: Placeholder, meta: { title: 'menu.dictionary', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemDictionaryList] } },
        { path: 'system/workflow', name: 'SystemWorkflow', component: Placeholder, meta: { title: 'menu.workflow', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemWorkflowList] } },
        { path: 'system/job', name: 'SystemJob', component: Placeholder, meta: { title: 'menu.job', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemJobList] } },
        { path: 'system/page', name: 'SystemPage', component: () => import('@/views/system/page/index.vue'), meta: { title: 'menu.page', parent: 'menu.system', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemPageDesign] } },
        { path: 'system/log', redirect: '/system/log/login' },
        { path: 'system/log/login', name: 'SystemLoginLog', component: Placeholder, meta: { title: 'menu.loginLog', parent: 'menu.log', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemLoginLogList] } },
        { path: 'system/log/operation', name: 'SystemOperationLog', component: Placeholder, meta: { title: 'menu.operationLog', parent: 'menu.log', module: MODULE_KEYS.systemManagement, permissions: [PERMISSIONS.systemOperationLogList] } },
        { path: 'project/moduhub', name: 'ProjectModuhub', component: () => import('@/views/project/moduhub/index.vue'), meta: { title: 'menu.moduhub', parent: 'menu.market', module: MODULE_KEYS.marketplace, permissions: [PERMISSIONS.marketModuhubList] } },
        { path: 'project/plughub', name: 'ProjectPlughub', component: () => import('@/views/project/plughub/index.vue'), meta: { title: 'menu.plughub', parent: 'menu.market', module: MODULE_KEYS.marketplace, permissions: [PERMISSIONS.marketPlughubList] } },
        { path: 'about', name: 'About', component: Placeholder, meta: { title: 'menu.about', module: MODULE_KEYS.aboutPage } },
        {
          path: 'p/:pageCode',
          name: 'DynamicPage',
          component: () => import('@/views/dynamic-page/index.vue'),
          meta: { title: 'menu.dynamicPage' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/workbench',
    },
  ],
})

router.beforeEach(async (to) => {
  const userStore = useUserStore()
  const permissionStore = usePermissionStore()

  // Already signed in: never show the login page again
  if (to.name === 'Login') {
    if (!userStore.token) return true
    return isSafeRedirect(to.query.redirect) ? to.query.redirect : { path: '/' }
  }

  if (to.meta.public) return true

  if (!userStore.token) {
    return { path: '/login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } }
  }

  // Token restored from storage but the session profile is not loaded yet (page reload)
  if (!permissionStore.loaded) {
    try {
      await userStore.fetchCurrentUser()
    } catch {
      userStore.clearAuth()
      return { path: '/login', query: { redirect: to.fullPath } }
    }
  }

  const prefsStore = usePreferencesStore()
  const modulesStore = useModulesStore()
  // Personal settings are isolated per login user; reload preferences on account switch.
  const targetScope = userStore.username || DEFAULT_SCOPE
  if (getSettingsScope() !== targetScope) {
    setSettingsScope(targetScope)
    prefsStore.reload()
    useRoleStore().reload()
    useRoleStore().reset()
    useMenuStore().reset()
    void modulesStore.refreshPolicy(targetScope)
    if (getSettingsRepository().hydrate) {
      void userSettings.hydrate().then(() => {
        usePreferencesStore().reload()
        useRoleStore().reload()
      })
    }
  }

  // Navigation menu comes from the backend; load asynchronously so routing stays responsive.
  if (!useMenuStore().loaded) {
    void useMenuStore().load()
  }

  // Disabled modules are never loaded: block navigation before the lazy chunk is requested.
  const moduleKey = to.meta.module
  if (moduleKey && !modulesStore.enabled(moduleKey)) {
    return { path: '/workbench' }
  }

  // Role / permission gate declared on the route
  if (!permissionStore.canAccess(to.meta)) {
    return { path: '/403' }
  }

  return true
})

router.afterEach((to) => {
  syncDocumentTitle(to)
})

export default router
