import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { i18n } from '@/locales'

/** Translation key of the active route; route metadata is the single source of truth. */
export function resolveRouteTitleKey(route: RouteLocationNormalizedLoaded): string {
  return (route.meta.title as string | undefined) || 'app.name'
}

/** Keep the browser tab title localized for both the route and the current language. */
export function syncDocumentTitle(route: RouteLocationNormalizedLoaded): void {
  if (typeof document === 'undefined') return
  const { t } = i18n.global
  const title = t(resolveRouteTitleKey(route))
  const appName = t('app.name')
  document.title = title === appName ? appName : `${title} - ${appName}`
}
