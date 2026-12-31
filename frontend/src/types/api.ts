/** Shared API contract types for the Spring Boot backend. */

/** Unified response envelope: code 0 = success, non-zero = business error. */
export interface ApiEnvelope<T> {
  code: number
  message: string
  data: T
  traceId?: string
}

/** Common paging request; page starts at 1. */
export interface PageQuery {
  page?: number
  size?: number
  sort?: string
}

/** Common paging response. */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  size: number
}
