import { http } from '@/utils/request'
import type {
  CaptchaResponse,
  CurrentUser,
  LoginPayload,
  LoginResult,
} from '@/types/auth'

export const authApi = {
  captcha: () => http.get<CaptchaResponse>('/auth/captcha', undefined, { skipAuth: true }),
  login: (payload: LoginPayload) => http.post<LoginResult>('/auth/login', payload, { skipAuth: true }),
  refresh: () =>
    http.post<LoginResult>('/auth/refresh', undefined, {
      skipAuth: true,
      retryOnUnauthorized: false,
    }),
  logout: () => http.post<void>('/auth/logout', undefined, { retryOnUnauthorized: false }),
  me: () => http.get<CurrentUser>('/auth/me'),
}
