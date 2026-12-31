import { createApp, watch } from 'vue'
import { createPinia } from 'pinia'
import { icons } from '@/icons'
import { i18n } from '@/locales'
import { syncDocumentTitle } from '@/router/title'
import { usePreferencesStore } from '@/stores/preferences'
import { useUserStore } from '@/stores/user'
import { configureHttp, UNAUTHORIZED_EVENT } from '@/utils/request'
import { vPermission, vRole } from '@/directives/permission'
// ElMessage is imperative; an explicit import bypasses resolver style injection, so import it manually
import 'element-plus/theme-chalk/el-message.css'
// Official Element Plus dark CSS vars (activated by html.dark) for on-demand components
import 'element-plus/theme-chalk/dark/css-vars.css'
import '@/styles/index.scss'
import '@/styles/preferences.scss'

import App from './App.vue'
import router from './router'

const app = createApp(App)

// Dynamic <component :is="iconName"> needs global registration; only icons in use are registered.
// All icons come from lucide-vue-next (https://lucide.dev/icons/).
for (const [key, component] of Object.entries(icons)) {
  app.component(key, component)
}

app.directive('permission', vPermission)
app.directive('role', vRole)

const pinia = createPinia()
app.use(pinia)
app.use(i18n)
app.use(router)

// Instantiate preferences early so theme and locale also apply on the login page
usePreferencesStore()

// HTTP client: token from the user store, silent refresh on 401, centralized sign-out
const userStore = useUserStore()
configureHttp({
  getToken: () => userStore.token,
  refreshToken: () => userStore.refreshToken(),
})
window.addEventListener(UNAUTHORIZED_EVENT, () => {
  userStore.clearAuth()
  const current = router.currentRoute.value
  if (current.name === 'Login') return
  const redirect = current.fullPath && current.fullPath !== '/' ? current.fullPath : undefined
  void router.replace({ path: '/login', query: redirect ? { redirect } : undefined })
})

// Re-localize the browser title whenever the persisted locale or the active route changes
watch(
  [i18n.global.locale, () => router.currentRoute.value],
  () => syncDocumentTitle(router.currentRoute.value),
  { immediate: true }
)

app.mount('#app')
