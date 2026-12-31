import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { usePreferencesStore } from '@/stores/preferences'
import { useModulesStore } from '@/stores/modules'
import { useRoleStore } from '@/stores/role'
import { MODULE_KEYS } from '@/modules'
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
        { path: 'system/account', name: 'SystemAccount', component: Placeholder, meta: { title: 'menu.account', parent: 'menu.system', module: MODULE_KEYS.systemManagement } },
        { path: 'system/role', name: 'SystemRole', component: Placeholder, meta: { title: 'menu.role', parent: 'menu.system', module: MODULE_KEYS.systemManagement } },
        { path: 'system/menu', name: 'SystemMenu', component: Placeholder, meta: { title: 'menu.menu', parent: 'menu.system', module: MODULE_KEYS.systemManagement } },
        { path: 'system/department', name: 'SystemDepartment', component: Placeholder, meta: { title: 'menu.department', parent: 'menu.system', module: MODULE_KEYS.systemManagement } },
        { path: 'system/company', name: 'SystemCompany', component: Placeholder, meta: { title: 'menu.company', parent: 'menu.system', module: MODULE_KEYS.systemManagement } },
        { path: 'system/dictionary', name: 'SystemDictionary', component: Placeholder, meta: { title: 'menu.dictionary', parent: 'menu.system', module: MODULE_KEYS.systemManagement } },
        { path: 'system/workflow', name: 'SystemWorkflow', component: Placeholder, meta: { title: 'menu.workflow', parent: 'menu.system', module: MODULE_KEYS.systemManagement } },
        { path: 'system/job', name: 'SystemJob', component: Placeholder, meta: { title: 'menu.job', parent: 'menu.system', module: MODULE_KEYS.systemManagement } },
        { path: 'system/page', name: 'SystemPage', component: Placeholder, meta: { title: 'menu.page', parent: 'menu.system', module: MODULE_KEYS.systemManagement } },
        { path: 'system/log', redirect: '/system/log/login' },
        { path: 'system/log/login', name: 'SystemLoginLog', component: Placeholder, meta: { title: 'menu.loginLog', parent: 'menu.log', module: MODULE_KEYS.systemManagement } },
        { path: 'system/log/operation', name: 'SystemOperationLog', component: Placeholder, meta: { title: 'menu.operationLog', parent: 'menu.log', module: MODULE_KEYS.systemManagement } },
        { path: 'project/moduhub', name: 'ProjectModuhub', component: Placeholder, meta: { title: 'menu.moduhub', parent: 'menu.market', module: MODULE_KEYS.marketplace } },
        { path: 'project/plughub', name: 'ProjectPlughub', component: Placeholder, meta: { title: 'menu.plughub', parent: 'menu.market', module: MODULE_KEYS.marketplace } },
        { path: 'about', name: 'About', component: Placeholder, meta: { title: 'menu.about', module: MODULE_KEYS.aboutPage } },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/workbench',
    },
  ],
})

router.beforeEach((to, _from, next) => {
  const userStore = useUserStore()
  if (!to.meta.public && !userStore.token) {
    next('/login')
    return
  }

  const prefsStore = usePreferencesStore()
  const modulesStore = useModulesStore()
  // Personal settings are isolated per login user; reload preferences on account switch.
  const targetScope = userStore.username || DEFAULT_SCOPE
  if (getSettingsScope() !== targetScope) {
    setSettingsScope(targetScope)
    prefsStore.reload()
    useRoleStore().reload()
    void modulesStore.refreshPolicy(targetScope)
    if (getSettingsRepository().hydrate) {
      void userSettings.hydrate().then(() => {
        usePreferencesStore().reload()
        useRoleStore().reload()
      })
    }
  }

  // Disabled modules are never loaded: block navigation before the lazy chunk is requested.
  const moduleKey = to.meta.module as string | undefined
  if (moduleKey && !modulesStore.enabled(moduleKey)) {
    next('/workbench')
    return
  }
  next()
})

router.afterEach((to) => {
  syncDocumentTitle(to)
})

export default router
