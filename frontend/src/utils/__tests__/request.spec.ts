import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, configureHttp, http, request, resetHttpConfig } from '../request'

interface MockResponseInit {
  status?: number
  statusText?: string
  headers?: Record<string, string>
}

const mockResponse = (body: unknown, init: MockResponseInit = {}) => {
  const status = init.status ?? 200
  const headers = new Map(Object.entries({ 'Content-Type': 'application/json', ...init.headers }))
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: init.statusText ?? '',
    headers: { get: (name: string) => headers.get(name) ?? null },
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  } as unknown as Response
}

const envelope = <T>(data: T, overrides: Record<string, unknown> = {}) => ({
  code: 0,
  message: 'ok',
  data,
  ...overrides,
})

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  resetHttpConfig()
  localStorage.clear()
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  configureHttp({ baseUrl: 'http://api.test', getToken: () => 'token-1' })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  resetHttpConfig()
  localStorage.clear()
})

describe('request', () => {
  it('builds the URL, injects the token and unwraps data', async () => {
    fetchMock.mockResolvedValue(mockResponse(envelope({ id: 1 })))
    const data = await http.get('/users/me', {
      keyword: 'a b',
      page: 1,
      empty: undefined,
      nil: null,
    })
    expect(data).toEqual({ id: 1 })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/users/me?keyword=a+b&page=1')
    expect(init.method).toBe('GET')
    const headers = init.headers as Headers
    expect(headers.get('Authorization')).toBe('Bearer token-1')
    expect(headers.get('Accept')).toBe('application/json')
  })

  it('serializes JSON bodies and skips auth when requested', async () => {
    fetchMock.mockResolvedValue(mockResponse(envelope(null)))
    await http.post('/auth/login', { username: 'admin' }, { skipAuth: true })

    const init = fetchMock.mock.calls[0][1]
    const headers = init.headers as Headers
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{"username":"admin"}')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(headers.get('Authorization')).toBeNull()
  })

  it('sends FormData without forcing a Content-Type', async () => {
    fetchMock.mockResolvedValue(mockResponse(envelope({ url: '/files/a.txt' })))
    const form = new FormData()
    form.append('file', new Blob(['x']), 'a.txt')
    await http.post('/files', form)

    const init = fetchMock.mock.calls[0][1]
    expect((init.headers as Headers).get('Content-Type')).toBeNull()
    expect(init.body).toBe(form)
  })

  it('raises ApiError for business error codes', async () => {
    fetchMock.mockResolvedValue(
      mockResponse({ code: 1001, message: 'bad state', data: null, traceId: 'trace-1' })
    )
    const error = await http.get('/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ code: 1001, message: 'bad state', traceId: 'trace-1' })
  })

  it('raises ApiError for non-2xx responses', async () => {
    fetchMock.mockResolvedValue(
      mockResponse(
        { code: 500, message: 'boom', data: null, traceId: 'trace-2' },
        { status: 500, statusText: 'Server Error' }
      )
    )
    await expect(http.get('/x')).rejects.toMatchObject({
      status: 500,
      code: 500,
      traceId: 'trace-2',
      message: 'boom',
    })
  })

  it('returns the full envelope when raw is true', async () => {
    const body = envelope('ok', { traceId: 'trace-3' })
    fetchMock.mockResolvedValue(mockResponse(body))
    const full = await request<typeof body>('/x', { raw: true })
    expect(full).toEqual(body)
  })

  it('returns undefined for 204 responses', async () => {
    fetchMock.mockResolvedValue(mockResponse('', { status: 204 }))
    await expect(http.delete('/x')).resolves.toBeUndefined()
  })

  it('passes non-envelope JSON payloads through', async () => {
    fetchMock.mockResolvedValue(mockResponse({ hello: 'world' }))
    await expect(http.get('/x')).resolves.toEqual({ hello: 'world' })
  })

  it('refreshes once on 401 and retries concurrent requests', async () => {
    let token = 'old'
    let refreshCalls = 0
    configureHttp({
      getToken: () => token,
      refreshToken: async () => {
        refreshCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 5))
        token = 'new'
        return true
      },
    })
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      const auth = (init.headers as Headers).get('Authorization')
      if (auth === 'Bearer old') {
        return mockResponse({ code: 401, message: 'expired', data: null }, { status: 401 })
      }
      return mockResponse(envelope('ok'))
    })

    const results = await Promise.all([http.get('/a'), http.get('/b')])
    expect(results).toEqual(['ok', 'ok'])
    expect(refreshCalls).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('calls onUnauthorized when refresh fails', async () => {
    const onUnauthorized = vi.fn()
    configureHttp({
      getToken: () => 'old',
      refreshToken: async () => false,
      onUnauthorized,
    })
    fetchMock.mockResolvedValue(
      mockResponse({ code: 401, message: 'expired', data: null }, { status: 401 })
    )

    await expect(http.get('/x')).rejects.toMatchObject({ status: 401, code: 401, message: 'expired' })
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('aborts timed out requests with a client error code', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            const error = new Error('aborted')
            error.name = 'AbortError'
            reject(error)
          })
        })
    )

    const promise = http.get('/slow', undefined, { timeoutMs: 1000 })
    const assertion = expect(promise).rejects.toMatchObject({ code: -2 })
    await vi.advanceTimersByTimeAsync(1000)
    await assertion
  })
})
