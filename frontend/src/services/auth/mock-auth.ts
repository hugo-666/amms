// Development-only auth mock. Loaded lazily only when
// `import.meta.env.DEV && VITE_AUTH_MODE === 'mock'` (see frontend/.env.development),
// so the UI stays usable without a local backend. Production builds never import this module.
import { i18n } from '@/locales'
import { ApiError } from '@/utils/request'
import type { CaptchaResponse, CurrentUser, LoginPayload, LoginResult } from '@/types/auth'

interface MockAccount {
  password: string
  roles: string[]
  permissions: string[]
}

// Dev sample accounts (documented in frontend/README.md). Never present in production builds.
const ACCOUNTS: Record<string, MockAccount> = {
  admin: { password: '123456', roles: ['admin'], permissions: ['*'] },
  vben: {
    password: 'vben123',
    roles: ['engineer'],
    permissions: ['system:account:list', 'system:role:list'],
  },
  observer: { password: 'observer123', roles: ['observer'], permissions: [] },
}

const STORAGE_KEY = 'amms-mock-user'
const BG_WIDTH = 340
const BG_HEIGHT = 212
const PIECE_SIZE = 56

const t = () => i18n.global.t

const svgDataUrl = (svg: string): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

const unauthorized = () => new ApiError(t()('login.sessionExpired'), { code: 401, status: 401 })

export async function mockCaptcha(): Promise<CaptchaResponse> {
  const holeX = 56 + Math.floor(Math.random() * (BG_WIDTH - PIECE_SIZE - 112))
  const y = 24 + Math.floor(Math.random() * (BG_HEIGHT - PIECE_SIZE - 48))
  const blobX = 70 + Math.floor(Math.random() * 180)
  const blobY = 40 + Math.floor(Math.random() * 120)
  const bg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${BG_WIDTH}" height="${BG_HEIGHT}" viewBox="0 0 ${BG_WIDTH} ${BG_HEIGHT}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#1d4ed8"/><stop offset="0.55" stop-color="#6d28d9"/><stop offset="1" stop-color="#0ea5e9"/>` +
    `</linearGradient></defs>` +
    `<rect width="${BG_WIDTH}" height="${BG_HEIGHT}" fill="url(#g)"/>` +
    `<circle cx="${blobX}" cy="${blobY}" r="46" fill="rgba(255,255,255,0.16)"/>` +
    `<circle cx="${BG_WIDTH - blobX}" cy="${BG_HEIGHT - blobY}" r="30" fill="rgba(255,255,255,0.12)"/>` +
    `<rect x="${holeX}" y="${y}" width="${PIECE_SIZE}" height="${PIECE_SIZE}" rx="8" ` +
    `fill="rgba(0,0,0,0.45)" stroke="rgba(255,255,255,0.75)" stroke-width="1.5"/></svg>`
  const slider =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PIECE_SIZE}" height="${PIECE_SIZE}" ` +
    `viewBox="0 0 ${PIECE_SIZE} ${PIECE_SIZE}">` +
    `<rect width="${PIECE_SIZE}" height="${PIECE_SIZE}" rx="8" fill="rgba(255,255,255,0.88)" stroke="#ffffff" stroke-width="1.5"/>` +
    `<rect x="18" y="18" width="20" height="20" rx="4" fill="rgba(109,40,217,0.45)"/></svg>`
  return { captchaId: `mock-${Date.now()}`, bg: svgDataUrl(bg), slider: svgDataUrl(slider), y }
}

export async function mockLogin(payload: LoginPayload): Promise<LoginResult> {
  if (!payload.captchaId || !payload.captchaToken) {
    throw new ApiError(t()('login.slideRequired'), { code: 400, status: 400 })
  }
  const account = ACCOUNTS[payload.username]
  if (!account || account.password !== payload.password) {
    throw new ApiError(t()('login.failed'), { code: 401, status: 401 })
  }
  localStorage.setItem(STORAGE_KEY, payload.username)
  return { token: `mock-token-${payload.username}-${Date.now()}`, expiresIn: 1800 }
}

export async function mockMe(): Promise<CurrentUser> {
  const username = localStorage.getItem(STORAGE_KEY)
  const account = username ? ACCOUNTS[username] : undefined
  if (!username || !account) throw unauthorized()
  return {
    id: `mock-${username}`,
    username,
    nickname: username,
    tenantId: 'macau-skylink',
    company: 'Macau Skylink International Cargo Airlines',
    roles: account.roles,
    permissions: account.permissions,
    locale: 'en-US',
    timezone: 'Asia/Macau',
  }
}

export async function mockRefresh(): Promise<LoginResult> {
  const username = localStorage.getItem(STORAGE_KEY)
  if (!username || !ACCOUNTS[username]) throw unauthorized()
  return { token: `mock-token-${username}-${Date.now()}`, expiresIn: 1800 }
}

export function mockLogout(): void {
  localStorage.removeItem(STORAGE_KEY)
}
