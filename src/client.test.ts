import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { APIClient, APIError, isSessionEnded } from './client'
import { MemoryTokenStore } from './token-store'

const BASE_URL = 'https://api.mitumba.test'

describe('APIClient', () => {
  let client: APIClient

  beforeEach(() => {
    client = new APIClient({ baseUrl: BASE_URL, tokenStore: new MemoryTokenStore() })
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('performs a successful GET request', async () => {
    const mockData = { data: 'test' }
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => mockData,
    } as Response)

    const result = await client.get('/test')
    
    expect(globalThis.fetch).toHaveBeenCalledWith(`${BASE_URL}/test`, expect.objectContaining({
      method: 'GET',
    }))
    expect(result).toEqual(mockData)
  })

  it('serializes query parameters correctly', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response)

    await client.get('/test', { foo: 'bar', num: 123, empty: undefined, flag: true })

    expect(globalThis.fetch).toHaveBeenCalledWith(`${BASE_URL}/test?foo=bar&num=123&flag=true`, expect.anything())
  })

  it('injects Authorization header when token is set', async () => {
    await client.setToken('test-token')
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response)

    await client.get('/test')

    const callArgs = vi.mocked(globalThis.fetch).mock.calls[0]
    const requestInit = callArgs[1] as RequestInit
    const headers = requestInit.headers as Headers
    expect(headers.get('Authorization')).toBe('Bearer test-token')
  })

  it('recovers an aborted checkout initiation by explicitly retrying the same request', async () => {
    await client.setToken('checkout-token')
    const input = {
      order_id: 'order_checkout_1',
      idempotency_key: 'checkout_attempt_1',
      method: { type: 'mobile_money', phone: '+254700000000' },
    } as const
    const response = {
      version: 1,
      order_id: input.order_id,
      attempt: {
        id: 'attempt_checkout_1',
        sequence: 1,
        provider: 'daraja',
        status: 'initiated',
      },
      next_action: { type: 'await_confirmation' },
    } as const
    const abortError = new Error('The operation was aborted')
    abortError.name = 'AbortError'
    vi.mocked(globalThis.fetch)
      .mockRejectedValueOnce(abortError)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => response,
      } as Response)

    const cancelledController = new AbortController()
    cancelledController.abort()
    await expect(client.post('/pay/checkout/initiate', input, {
      signal: cancelledController.signal,
    })).rejects.toBe(abortError)

    const retryController = new AbortController()
    const result = await client.post('/pay/checkout/initiate', input, {
      signal: retryController.signal,
    })

    expect(result).toBe(response)
    expect(globalThis.fetch).toHaveBeenCalledTimes(2)
    const [cancelledUrl, cancelledInit] = vi.mocked(globalThis.fetch).mock.calls[0]
    const [retryUrl, retryInit] = vi.mocked(globalThis.fetch).mock.calls[1]
    expect(cancelledUrl).toBe(`${BASE_URL}/pay/checkout/initiate`)
    expect(retryUrl).toBe(cancelledUrl)
    expect(cancelledInit?.method).toBe('POST')
    expect(retryInit?.method).toBe('POST')
    expect(cancelledInit?.body).toBe(JSON.stringify(input))
    expect(retryInit?.body).toBe(cancelledInit?.body)
    expect(cancelledInit?.signal).toBe(cancelledController.signal)
    expect(retryInit?.signal).toBe(retryController.signal)
    expect((cancelledInit?.headers as Headers).get('Authorization')).toBe('Bearer checkout-token')
    expect((retryInit?.headers as Headers).get('Content-Type')).toBe('application/json')
  })

  it('throws APIError on non-2xx response', async () => {
    const errorResponse = { error: 'invalid_input', message: 'Bad request' }
    vi.mocked(globalThis.fetch).mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => errorResponse,
    } as Response)

    await expect(client.get('/test')).rejects.toThrow(APIError)
    
    try {
      await client.get('/test')
    } catch (err) {
      expect(err).toBeInstanceOf(APIError)
      const apiErr = err as APIError
      expect(apiErr.code).toBe('invalid_input')
      expect(apiErr.status).toBe(400)
      expect(apiErr.message).toBe('Bad request')
    }
  })

  it('handles 204 No Content', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: true,
      status: 204,
    } as Response)

    const result = await client.delete('/test')
    expect(result).toBeUndefined()
  })

  describe('getFile', () => {
    it('returns the body as a blob with its content type and headers, authenticated like any GET', async () => {
      client = new APIClient({ baseUrl: BASE_URL, token: 'tok', tokenStore: new MemoryTokenStore() })
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(new Response(new Uint8Array([37, 80, 68, 70]), {
        status: 200,
        headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="a.pdf"' },
      }))

      const file = await client.getFile('/orders/o1/document', { v: 1 })

      const [url, init] = vi.mocked(globalThis.fetch).mock.calls[0]!
      expect(url).toBe(`${BASE_URL}/orders/o1/document?v=1`)
      expect((init!.headers as Headers).get('Authorization')).toBe('Bearer tok')
      expect(init!.method).toBe('GET')
      expect(file.contentType).toBe('application/pdf')
      expect(file.headers.get('Content-Disposition')).toBe('inline; filename="a.pdf"')
      expect(new Uint8Array(await file.blob.arrayBuffer())).toEqual(new Uint8Array([37, 80, 68, 70]))
    })

    it('names a body without a content type as octet-stream', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        blob: async () => new Blob([new Uint8Array([1])]),
      } as unknown as Response)
      expect((await client.getFile('/b')).contentType).toBe('application/octet-stream')
    })

    it('decodes an error response like any request', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: 'document_not_found', message: 'No document.' }),
      } as Response)
      await expect(client.getFile('/orders/o1/document')).rejects.toMatchObject({ status: 404, code: 'document_not_found' })
    })
  })

  it('automatically refreshes token on 401', async () => {
    const onTokenRefresh = vi.fn()
    client = new APIClient({ 
      baseUrl: BASE_URL, 
      token: 'old-token', 
      refreshToken: 'refresh-token',
      onTokenRefresh,
      tokenStore: new MemoryTokenStore(),
    })

    // First call: returns 401
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: 'unauthorized' }),
    } as Response)

    // Refresh call: returns new tokens
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ access_token: 'new-token', refresh_token: 'new-refresh' }),
    } as Response)

    // Retry call: returns 200 with data
    const mockData = { success: true }
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => mockData,
    } as Response)

    const result = await client.get('/protected')

    expect(result).toEqual(mockData)
    expect(globalThis.fetch).toHaveBeenCalledTimes(3)
    expect(onTokenRefresh).toHaveBeenCalledWith({ token: 'new-token', refreshToken: 'new-refresh' })
    
    const lastCallInit = vi.mocked(globalThis.fetch).mock.calls[2][1] as RequestInit
    expect((lastCallInit.headers as Headers).get('Authorization')).toBe('Bearer new-token')
  })

  it('retries requests on 5xx errors with exponential backoff', async () => {
    client = new APIClient({ baseUrl: BASE_URL, maxRetries: 2, debug: false, tokenStore: new MemoryTokenStore() })

    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce({ ok: false, status: 503 } as Response)
      .mockResolvedValueOnce({ ok: false, status: 500 } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) } as Response)

    const result = await client.get('/retry-test')
    
    expect(result).toEqual({ ok: true })
    expect(globalThis.fetch).toHaveBeenCalledTimes(3)
  })

  it('aborts the request when AbortSignal is aborted', async () => {
    const abortError = new Error('The operation was aborted')
    abortError.name = 'AbortError'
    
    vi.mocked(globalThis.fetch).mockRejectedValueOnce(abortError)

    const controller = new AbortController()
    controller.abort()

    await expect(client.get('/abort-test', undefined, { signal: controller.signal })).rejects.toThrow('The operation was aborted')
    
    const callArgs = vi.mocked(globalThis.fetch).mock.calls[0]
    expect((callArgs[1] as RequestInit).signal).toBe(controller.signal)
  })

  it('calls onAuthExpired when refresh fails', async () => {
    const onAuthExpired = vi.fn()
    client = new APIClient({
      baseUrl: BASE_URL,
      token: 'expired-token',
      refreshToken: 'bad-refresh',
      onAuthExpired,
      tokenStore: new MemoryTokenStore(),
    })

    // First call: 401
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: false, status: 401, json: async () => ({ error: 'unauthorized' }),
    } as Response)

    // Refresh call: fails
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: false, status: 401, json: async () => ({ error: 'invalid_token' }),
    } as Response)

    await expect(client.get('/protected')).rejects.toThrow(APIError)
    expect(onAuthExpired).toHaveBeenCalledOnce()
  })
})


describe('custom request headers', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })
  it('sends a one-off protocol header', async () => {
    const client = new APIClient({ baseUrl: BASE_URL })
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) } as Response)

    await client.post('/auth/root/setup', { email: 'root@mitumba.africa' }, {
      headers: { 'X-Root-Setup-Secret': 'one-time' },
    })

    const init = vi.mocked(globalThis.fetch).mock.calls.at(-1)?.[1] as RequestInit
    expect((init.headers as Headers).get('X-Root-Setup-Secret')).toBe('one-time')
  })

  it('does not let a custom header replace the SDK session token', async () => {
    const client = new APIClient({ baseUrl: BASE_URL })
    await client.setToken('real-session')
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) } as Response)

    await client.get('/admin/stats', undefined, {
      headers: { Authorization: 'Bearer attacker-chosen' },
    })

    const init = vi.mocked(globalThis.fetch).mock.calls.at(-1)?.[1] as RequestInit
    expect((init.headers as Headers).get('Authorization')).toBe('Bearer real-session')
  })
})


describe('token refresh failure classification', () => {
  const expiringToken = (): string => {
    const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 10 }))
    return `header.${payload}.signature`
  }

  beforeEach(() => {
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    ['AbortError', Object.assign(new Error('aborted replay'), { name: 'AbortError' })],
    ['network error', new TypeError('offline replay')],
  ])('propagates a replay %s without expiring a successfully refreshed session', async (_label, replayError) => {
    const onAuthExpired = vi.fn()
    const store = new MemoryTokenStore()
    const client = new APIClient({
      baseUrl: BASE_URL,
      token: 'old-access',
      refreshToken: 'valid-refresh',
      onAuthExpired,
      tokenStore: store,
      maxRetries: 0,
    })
    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce({ ok: false, status: 401 } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: 'fresh-access', refresh_token: 'fresh-refresh' }),
      } as Response)
      .mockRejectedValueOnce(replayError)

    await expect(client.get('/protected')).rejects.toBe(replayError)
    expect(onAuthExpired).not.toHaveBeenCalled()
    expect(client.getToken()).toBe('fresh-access')
    expect(await store.getRefreshToken()).toBe('fresh-refresh')
  })

  it.each([
    ['offline', new TypeError('offline')],
    ['abort', Object.assign(new Error('aborted'), { name: 'AbortError' })],
  ])('preserves tokens when proactive refresh fails from %s', async (_label, refreshError) => {
    const store = new MemoryTokenStore()
    const token = expiringToken()
    const client = new APIClient({ baseUrl: BASE_URL, token, refreshToken: 'valid-refresh', tokenStore: store })
    const controller = new AbortController()
    vi.mocked(globalThis.fetch).mockRejectedValueOnce(refreshError)

    await expect(client.ensureFreshToken({ signal: controller.signal })).rejects.toBe(refreshError)
    expect(client.getToken()).toBe(token)
    expect(await store.getRefreshToken()).toBe('valid-refresh')
    expect((vi.mocked(globalThis.fetch).mock.calls[0]![1] as RequestInit).signal).toBe(controller.signal)
  })

  it('preserves tokens for refresh 5xx and malformed transient responses', async () => {
    const store = new MemoryTokenStore()
    const token = expiringToken()
    const client = new APIClient({ baseUrl: BASE_URL, token, refreshToken: 'valid-refresh', tokenStore: store })
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: false, status: 503, statusText: 'Unavailable', json: async () => ({ error: 'temporarily_unavailable' }),
    } as Response)
    await expect(client.ensureFreshToken()).rejects.toMatchObject({ status: 503, code: 'temporarily_unavailable' })
    expect(client.getToken()).toBe(token)
    expect(await store.getRefreshToken()).toBe('valid-refresh')

    vi.mocked(globalThis.fetch).mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ nope: true }) } as Response)
    await expect(client.ensureFreshToken()).rejects.toMatchObject({ code: 'refresh_response_invalid' })
    expect(client.getToken()).toBe(token)
  })

  describe('a session signed out from another device', () => {
    const REVOKED = {
      error: 'session_revoked',
      message: 'You were signed out on another device. Please sign in again.',
      device: 'Pixel 7, Android',
      ended_at: '2027-01-10T09:30:00.000Z',
      ended_by_device: 'Chrome on Windows',
    }
    const reason = { reason: 'session_revoked', device: 'Pixel 7, Android', ended_at: '2027-01-10T09:30:00.000Z', ended_by_device: 'Chrome on Windows' }

    it('throws session_revoked with the reason, and tells onAuthExpired, when the proactive refresh is refused with it', async () => {
      const onAuthExpired = vi.fn()
      const store = new MemoryTokenStore()
      const client = new APIClient({ baseUrl: BASE_URL, token: expiringToken(), refreshToken: 'revoked', tokenStore: store, onAuthExpired, maxRetries: 0 })
      vi.mocked(globalThis.fetch).mockResolvedValueOnce({ ok: false, status: 401, json: async () => REVOKED } as Response)

      const error = await client.get('/protected').catch((caught: unknown) => caught)
      expect(error).toBeInstanceOf(APIError)
      expect(error).toMatchObject({ status: 401, code: 'session_revoked', message: REVOKED.message, body: { error: 'session_revoked', ...reason, message: REVOKED.message } })
      expect(isSessionEnded(error)).toBe(true)
      expect(onAuthExpired).toHaveBeenCalledExactlyOnceWith(reason)
      expect(await store.getRefreshToken()).toBeNull()
    })

    it('does the same when the refresh that follows a 401 is refused with it, and falls back to the default message', async () => {
      const onAuthExpired = vi.fn()
      const client = new APIClient({ baseUrl: BASE_URL, token: 'live', refreshToken: 'revoked', tokenStore: new MemoryTokenStore(), onAuthExpired, maxRetries: 0 })
      vi.mocked(globalThis.fetch)
        .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: 'unauthorized' }) } as Response)
        .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ ...REVOKED, message: '', device: null, ended_by_device: undefined }) } as Response)

      const error = await client.get('/protected').catch((caught: unknown) => caught)
      expect(error).toMatchObject({ code: 'session_revoked', message: 'You were signed out on another device. Please sign in again.' })
      expect(onAuthExpired).toHaveBeenCalledExactlyOnceWith({ ...reason, device: null, ended_by_device: null })
    })

    it('keeps session_expired, and calls onAuthExpired with nothing, for any other refusal', async () => {
      for (const body of [{ error: 'invalid_token' }, { error: 'session_revoked' }, 'not an object', null]) {
        const onAuthExpired = vi.fn()
        const client = new APIClient({ baseUrl: BASE_URL, token: expiringToken(), refreshToken: 'bad', tokenStore: new MemoryTokenStore(), onAuthExpired, maxRetries: 0 })
        vi.mocked(globalThis.fetch).mockResolvedValueOnce({ ok: false, status: 401, json: async () => body } as Response)
        const error = await client.get('/protected').catch((caught: unknown) => caught)
        expect(error).toMatchObject({ status: 401, code: 'session_expired' })
        expect(isSessionEnded(error)).toBe(false)
        expect(onAuthExpired).toHaveBeenCalledExactlyOnceWith()
      }
    })

    it('narrows only errors that carry the reason', () => {
      expect(isSessionEnded(new Error('x'))).toBe(false)
      expect(isSessionEnded(new APIError(401, { error: 'session_revoked', message: 'm' }))).toBe(false)
      expect(isSessionEnded(new APIError(403, { error: 'session_revoked', message: 'm' }, REVOKED))).toBe(false)
      expect(isSessionEnded(new APIError(401, { error: 'session_revoked', message: 'm' }, REVOKED))).toBe(true)
    })
  })

  it.each([400, 401])('reports a proactive refresh refused with %i as an expired session', async (status) => {
    const onAuthExpired = vi.fn()
    const store = new MemoryTokenStore()
    const client = new APIClient({
      baseUrl: BASE_URL, token: expiringToken(), refreshToken: 'revoked', tokenStore: store, onAuthExpired, maxRetries: 0,
    })
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({ ok: false, status } as Response)

    await expect(client.get('/protected')).rejects.toMatchObject({ status: 401, code: 'session_expired' })
    expect(onAuthExpired).toHaveBeenCalledOnce()
    // The protected request itself was never sent with the dead session.
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    expect(client.getToken()).toBeUndefined()
    expect(await store.getRefreshToken()).toBeNull()
  })

  it('does not expire the session when a proactive refresh fails transiently', async () => {
    const onAuthExpired = vi.fn()
    const client = new APIClient({ baseUrl: BASE_URL, token: expiringToken(), refreshToken: 'valid-refresh', tokenStore: new MemoryTokenStore(), onAuthExpired, maxRetries: 0 })
    vi.mocked(globalThis.fetch).mockRejectedValueOnce(new TypeError('offline'))
    await expect(client.get('/protected')).rejects.toBeInstanceOf(TypeError)
    expect(onAuthExpired).not.toHaveBeenCalled()
  })

  it.each([400, 401])('clears tokens only for definitive refresh credential status %i', async (status) => {
    const onAuthExpired = vi.fn()
    const store = new MemoryTokenStore()
    const client = new APIClient({
      baseUrl: BASE_URL, token: 'old', refreshToken: 'invalid', tokenStore: store, onAuthExpired, maxRetries: 0,
    })
    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce({ ok: false, status: 401 } as Response)
      .mockResolvedValueOnce({ ok: false, status } as Response)

    await expect(client.get('/protected')).rejects.toMatchObject({ code: 'session_expired' })
    expect(onAuthExpired).toHaveBeenCalledOnce()
    expect(client.getToken()).toBeUndefined()
    expect(await store.getRefreshToken()).toBeNull()
  })

  it('shares one in-flight proactive refresh across concurrent callers', async () => {
    const token = expiringToken()
    const client = new APIClient({ baseUrl: BASE_URL, token, refreshToken: 'refresh', tokenStore: new MemoryTokenStore() })
    let resolveRefresh!: (response: Response) => void
    vi.mocked(globalThis.fetch).mockReturnValueOnce(new Promise<Response>((resolve) => { resolveRefresh = resolve }))

    const first = client.ensureFreshToken()
    const second = client.ensureFreshToken()
    expect(globalThis.fetch).toHaveBeenCalledOnce()
    resolveRefresh({
      ok: true, status: 200, json: async () => ({ access_token: 'new', refresh_token: 'new-refresh' }),
    } as Response)
    await Promise.all([first, second])
    expect(client.getToken()).toBe('new')
  })
})


describe('isomorphic WebSocket factory', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('uses an injected transport without requiring a browser global', () => {
    const socket = { readyState: 0 } as unknown as import('./types').WebSocketLike
    const webSocketFactory = vi.fn(() => socket)
    const client = new APIClient({ baseUrl: BASE_URL, webSocketFactory })
    expect(client.createWebSocket('wss://example.test/socket', 'protocol')).toBe(socket)
    expect(webSocketFactory).toHaveBeenCalledWith('wss://example.test/socket', 'protocol')
  })

  it('uses globalThis.WebSocket when available and fails with a typed error otherwise', async () => {
    const Constructor = vi.fn(function MockSocket() { return { readyState: 0 } })
    vi.stubGlobal('WebSocket', Constructor)
    const client = new APIClient({ baseUrl: BASE_URL })
    client.createWebSocket('wss://example.test/socket', ['protocol'])
    expect(Constructor).toHaveBeenCalledWith('wss://example.test/socket', ['protocol'])

    vi.stubGlobal('WebSocket', undefined)
    expect(() => client.createWebSocket('wss://example.test/socket', 'protocol'))
      .toThrow('Messaging realtime is unavailable in this runtime.')
  })
})


describe('versioned API error envelopes', () => {
  beforeEach(() => { globalThis.fetch = vi.fn() })
  afterEach(() => vi.restoreAllMocks())

  it('normalizes nested Messaging v2 errors into APIError', async () => {
    const client = new APIClient({ baseUrl: BASE_URL, maxRetries: 0 })
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: false,
      status: 409,
      statusText: 'Conflict',
      json: async () => ({
        api_version: 2,
        error: { code: 'idempotency_conflict', message: 'Key reused', details: { field: 'body' } },
      }),
    } as Response)

    await expect(client.post('/notify/v2/inboxes/buyer/threads/t/messages', {})).rejects.toMatchObject({
      name: 'APIError', code: 'idempotency_conflict', status: 409, message: 'Key reused', details: { field: 'body' },
    })
  })

  it('uses a stable unknown error when an error body is malformed', async () => {
    const client = new APIClient({ baseUrl: BASE_URL, maxRetries: 0 })
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: false, status: 418, statusText: 'Unexpected', json: async () => ({ error: { nope: true } }),
    } as Response)
    await expect(client.get('/test')).rejects.toMatchObject({ code: 'unknown_error', message: 'Unexpected' })
  })
})


describe('core client lifecycle coverage', () => {
  beforeEach(() => { globalThis.fetch = vi.fn() })
  afterEach(() => vi.restoreAllMocks())

  it('sets, hydrates, detects, and clears a complete persisted session', async () => {
    const store = new MemoryTokenStore()
    const first = new APIClient({ baseUrl: BASE_URL, tokenStore: store })
    await first.setSession({ access_token: 'access', refresh_token: 'refresh' })
    expect(await first.isAuthenticated()).toBe(true)
    expect(first.getBaseUrl()).toBe(BASE_URL)

    const hydrated = new APIClient({ baseUrl: BASE_URL, tokenStore: store })
    await hydrated.hydrate()
    expect(hydrated.getToken()).toBe('access')
    await hydrated.clearToken()
    expect(await hydrated.isAuthenticated()).toBe(false)
  })

  it('executes PUT and PATCH wrappers with JSON bodies', async () => {
    const client = new APIClient({ baseUrl: BASE_URL, maxRetries: 0 })
    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ put: true }) } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ patch: true }) } as Response)
    await expect(client.put('/resource', { value: 1 })).resolves.toEqual({ put: true })
    await expect(client.patch('/resource', { value: 2 })).resolves.toEqual({ patch: true })
    expect(vi.mocked(globalThis.fetch).mock.calls.map((call) => (call[1] as RequestInit).method)).toEqual(['PUT', 'PATCH'])
  })

  it('recognizes a refresh-only stored session', async () => {
    const store = new MemoryTokenStore()
    await store.setTokens('', 'refresh-only')
    const client = new APIClient({ baseUrl: BASE_URL, tokenStore: store })
    expect(await client.isAuthenticated()).toBe(true)
  })
})


describe('APIClient IAM-aware token lifecycle', () => {
  const token = (payload: Record<string, unknown>): string => {
    const encode = (value: Record<string, unknown>) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
    return `${encode({ alg: 'none' })}.${encode(payload)}.signature`
  }

  beforeEach(() => {
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('refreshes an IAM token through /auth/iam/refresh and retries the request', async () => {
    const access = token({ ptype: 'iam', exp: Math.floor(Date.now() / 1000) + 600 })
    const store = new MemoryTokenStore()
    const client = new APIClient({ baseUrl: BASE_URL, token: access, refreshToken: 'iam-refresh', tokenStore: store })

    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: 'unauthorized' }) } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ access_token: 'new-iam-access', refresh_token: 'new-iam-refresh' }) } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) } as Response)

    await expect(client.get('/admin/stats')).resolves.toEqual({ ok: true })
    expect(globalThis.fetch).toHaveBeenNthCalledWith(2, `${BASE_URL}/auth/iam/refresh`, expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ refresh_token: 'iam-refresh' }),
    }))
  })

  it('derives IAM refresh after hydrating the access token from persistent storage', async () => {
    const access = token({ ptype: 'iam', exp: Math.floor(Date.now() / 1000) + 600 })
    const store = new MemoryTokenStore()
    await store.setTokens(access, 'stored-iam-refresh')
    const client = new APIClient({ baseUrl: BASE_URL, tokenStore: store })
    await client.hydrate()

    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: 'unauthorized' }) } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ access_token: 'new', refresh_token: 'new-refresh' }) } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) } as Response)

    await client.get('/auth/iam/me')
    expect(vi.mocked(globalThis.fetch).mock.calls[1]?.[0]).toBe(`${BASE_URL}/auth/iam/refresh`)
  })

  it('keeps consumer and malformed tokens on the ordinary refresh endpoint', async () => {
    for (const access of [token({ sub: 'user-1', exp: Math.floor(Date.now() / 1000) + 600 }), 'malformed']) {
      vi.mocked(globalThis.fetch).mockReset()
      const client = new APIClient({ baseUrl: BASE_URL, token: access, refreshToken: 'consumer-refresh', tokenStore: new MemoryTokenStore() })
      vi.mocked(globalThis.fetch)
        .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: 'unauthorized' }) } as Response)
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ access_token: 'new', refresh_token: 'new-refresh' }) } as Response)
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ok: true }) } as Response)
      await client.get('/protected')
      expect(vi.mocked(globalThis.fetch).mock.calls[1]?.[0]).toBe(`${BASE_URL}/auth/refresh`)
    }
  })

  it('does not refresh or retry an IAM login failure even if another session is loaded', async () => {
    const existing = token({ sub: 'user-1', exp: Math.floor(Date.now() / 1000) - 10 })
    const client = new APIClient({ baseUrl: BASE_URL, token: existing, refreshToken: 'old-refresh', tokenStore: new MemoryTokenStore() })
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      json: async () => ({ error: 'invalid_credentials', message: 'Invalid organization, email, or password.' }),
    } as Response)

    await expect(client.post('/auth/iam/login', { org: 'marketplace', email: 'ops@example.com', password: 'wrong' }))
      .rejects.toMatchObject({ code: 'invalid_credentials', status: 401 })
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
  })
})

describe('market refusals', () => {
  it('recognises market_unresolved (422) and market_locked (409) and nothing else', async () => {
    const { APIError, isMarketLocked, isMarketUnresolved } = await import('./client')
    const unresolved = new APIError(422, { error: 'market_unresolved', message: 'x' })
    const locked = new APIError(409, { error: 'market_locked', message: 'x' })
    expect(isMarketUnresolved(unresolved)).toBe(true)
    expect(isMarketUnresolved(locked)).toBe(false)
    expect(isMarketLocked(locked)).toBe(true)
    expect(isMarketLocked(unresolved)).toBe(false)
    expect(isMarketUnresolved(new APIError(409, { error: 'market_unresolved', message: 'x' }))).toBe(false)
    expect(isMarketUnresolved(new Error('market_unresolved'))).toBe(false)
  })
})
