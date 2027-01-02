import { http } from '@/utils/request'
import type { CurrentUser, LoginPayload, LoginResult, PublicTenant } from '@/types/auth'

export const authApi = {
  tenants: () => http.get<PublicTenant[]>('/auth/tenants', { skipAuth: true }),
  login: (payload: LoginPayload) => http.post<LoginResult>('/auth/login', payload, { skipAuth: true }),
  refresh: () =>
    http.post<LoginResult>('/auth/refresh', undefined, {
      skipAuth: true,
      retryOnUnauthorized: false,
    }),
  logout: () => http.post<void>('/auth/logout', undefined, { retryOnUnauthorized: false }),
  me: () => http.get<CurrentUser>('/auth/me'),
}
