// Unified HTTP client for the Spring Boot backend.
// Contract: every endpoint returns { code, message, data, traceId } with code 0 = success.
// Base URL: VITE_API_BASE_URL, defaults to /api/v1 (the dev server proxies /api to :8080).

import { SETTING_KEYS, userSettings } from '@/services/settings'
import type { ApiEnvelope } from '@/types/api'

export type { ApiEnvelope } from '@/types/api'

export const UNAUTHORIZED_EVENT = 'amms:unauthorized'

const DEFAULT_BASE_URL = '/api/v1'
const DEFAULT_TIMEOUT_MS = 15_000

export class ApiError extends Error {
  /** Business code from the envelope, HTTP status, or a negative client code */
  readonly code: number
  readonly status: number
  readonly traceId?: string

  constructor(message: string, options: { code?: number; status?: number; traceId?: string } = {}) {
    super(message)
    this.name = 'ApiError'
    this.code = options.code ?? -1
    this.status = options.status ?? 0
    this.traceId = options.traceId
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** Query parameters; null / undefined entries are skipped */
  query?: Record<string, string | number | boolean | null | undefined>
  /** JSON body; FormData / Blob / URLSearchParams / string are sent as-is */
  body?: unknown
  /** Override the configured base URL for this call */
  baseUrl?: string
  /** Skip the Authorization header (login, captcha, refresh) */
  skipAuth?: boolean
  /** Resolve the full envelope instead of unwrapping data */
  raw?: boolean
  /** Timeout in milliseconds; 0 disables it */
  timeoutMs?: number
  /** Retry once after a successful token refresh on 401 (default true) */
  retryOnUnauthorized?: boolean
}

export interface HttpConfig {
  baseUrl?: string
  getToken?: () => string | null | undefined
  /** Renew the access token; return true when the original request may be retried */
  refreshToken?: () => Promise<boolean> | boolean
  /** Called after an unrecoverable 401 */
  onUnauthorized?: () => void
}

function createDefaultConfig(): HttpConfig {
  const env = typeof import.meta !== 'undefined' ? import.meta.env : undefined
  return {
    baseUrl: env?.VITE_API_BASE_URL || DEFAULT_BASE_URL,
    getToken: () => userSettings.getGlobal(SETTING_KEYS.token),
    onUnauthorized: () => {
      userSettings.removeGlobal(SETTING_KEYS.token)
      userSettings.removeGlobal(SETTING_KEYS.username)
      if (typeof window !== 'undefined') window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    },
  }
}

let config: HttpConfig = createDefaultConfig()

/** Override part of the HTTP configuration (base URL, token provider, refresh handler...) */
export function configureHttp(patch: Partial<HttpConfig>): void {
  config = { ...config, ...patch }
}

/** Restore the default configuration; intended for tests */
export function resetHttpConfig(): void {
  config = createDefaultConfig()
  refreshing = null
}

export function getHttpConfig(): Readonly<HttpConfig> {
  return config
}

function buildUrl(
  path: string,
  query: RequestOptions['query'],
  baseUrl: string | undefined
): string {
  const base = (baseUrl ?? config.baseUrl ?? '').replace(/\/+$/, '')
  const url = /^https?:\/\//i.test(path)
    ? path
    : `${base}${path.startsWith('/') ? '' : '/'}${path}`
  if (!query) return url
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined) params.append(key, String(value))
  }
  const search = params.toString()
  return search ? `${url}?${search}` : url
}

function serializeBody(body: unknown, headers: Headers): BodyInit | undefined {
  if (body === undefined || body === null) return undefined
  if (
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams ||
    typeof body === 'string'
  ) {
    return body as BodyInit
  }
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  return JSON.stringify(body)
}

function isEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return typeof record.code === 'number' && 'data' in record
}

async function send(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController()
  const external = init.signal
  const abort = () => controller.abort()
  if (external) {
    if (external.aborted) controller.abort()
    else external.addEventListener('abort', abort, { once: true })
  }
  const timer = timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : undefined
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch (error) {
    const name = (error as { name?: string } | undefined)?.name
    if (name === 'AbortError') {
      const timedOut = !external?.aborted
      throw new ApiError(timedOut ? `Request timed out after ${timeoutMs}ms` : 'Request aborted', {
        code: timedOut ? -2 : -3,
      })
    }
    throw new ApiError(error instanceof Error ? error.message : 'Network error', { code: -1 })
  } finally {
    if (timer) clearTimeout(timer)
    external?.removeEventListener('abort', abort)
  }
}

async function parseResponse<T>(response: Response, raw: boolean): Promise<T> {
  const headerTraceId = response.headers.get('X-Trace-Id') ?? undefined
  if (response.status === 204) return undefined as T

  const text = await response.text()
  const contentType = response.headers.get('Content-Type') ?? ''
  let payload: unknown = text
  if (text && (contentType.includes('application/json') || /^[[{]/.test(text.trim()))) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }

  const envelope = isEnvelope(payload) ? payload : undefined
  if (!response.ok) {
    throw new ApiError(
      envelope?.message ||
        (typeof payload === 'string' && payload) ||
        response.statusText ||
        `HTTP ${response.status}`,
      {
        code: envelope?.code ?? response.status,
        status: response.status,
        traceId: envelope?.traceId ?? headerTraceId,
      }
    )
  }
  if (envelope) {
    if (envelope.code !== 0) {
      throw new ApiError(envelope.message || `Request failed (${envelope.code})`, {
        code: envelope.code,
        status: response.status,
        traceId: envelope.traceId ?? headerTraceId,
      })
    }
    return (raw ? envelope : envelope.data) as T
  }
  return payload as T
}

let refreshing: Promise<boolean> | null = null

/** Run the refresh handler at most once for concurrent 401 responses */
function refreshAccessToken(): Promise<boolean> {
  if (!config.refreshToken) return Promise.resolve(false)
  if (!refreshing) {
    const handler = config.refreshToken
    refreshing = Promise.resolve()
      .then(() => handler())
      .then((ok) => ok === true)
      .catch(() => false)
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

/** Send an API request and return the unwrapped `data` (or the full envelope with `raw`) */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    query,
    body,
    baseUrl,
    skipAuth = false,
    raw = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retryOnUnauthorized = true,
    ...init
  } = options

  const url = buildUrl(path, query, baseUrl)
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  const token = skipAuth ? null : config.getToken?.()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const payload = serializeBody(body, headers)

  const response = await send(url, { ...init, headers, body: payload }, timeoutMs)

  if (response.status === 401 && !skipAuth) {
    if (retryOnUnauthorized && (await refreshAccessToken())) {
      return request<T>(path, { ...options, retryOnUnauthorized: false })
    }
    config.onUnauthorized?.()
  }

  return parseResponse<T>(response, raw)
}

/** Convenience wrappers by HTTP method */
export const http = {
  get<T>(path: string, query?: RequestOptions['query'], options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'GET', query })
  },
  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'POST', body })
  },
  put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'PUT', body })
  },
  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'PATCH', body })
  },
  delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'DELETE' })
  },
}
