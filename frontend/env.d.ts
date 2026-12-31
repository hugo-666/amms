/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API base URL; defaults to /api/v1 (proxied to the backend in dev and prod) */
  readonly VITE_API_BASE_URL?: string
  /** Auth adapter: `api` (default) or `mock` (dev-only placeholder login) */
  readonly VITE_AUTH_MODE?: 'api' | 'mock'
}
