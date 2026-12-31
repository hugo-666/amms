import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** Reachable without signing in (login page only) */
    public?: boolean
    /** i18n key for the tab label / document title */
    title?: string
    /** Parent menu i18n key used by the breadcrumb */
    parent?: string
    /** Feature module that gates this route (never loaded when disabled) */
    module?: string
    /** Any-of role codes required to open this route */
    roles?: string[]
    /** Any-of permission codes required to open this route */
    permissions?: string[]
  }
}
