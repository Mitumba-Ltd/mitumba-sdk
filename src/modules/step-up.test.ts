import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient, APIError, StepUpCancelledError, stepUpRequirementOf, STEP_UP_GRANT_HEADER } from '../client'
import { MemoryTokenStore } from '../token-store'
import { StepUpModule, isStepUpCancelled } from './step-up'
import type { StepUpGrant, StepUpHandler, StepUpRequirement } from '../types/step-up'

const requirement = (over: Partial<StepUpRequirement> = {}): StepUpRequirement => ({
  action_id: 'payout.destination.add', tier: 'critical', max_age_seconds: 60, single_use: true, binding: 'request',
  request_hash: 'a'.repeat(64), methods: ['passkey', 'totp', 'sms', 'backup_code'], summary: 'Add a payout destination', ...over,
})
const grant = (over: Partial<StepUpGrant> = {}): StepUpGrant => ({
  grant: `${'g'.repeat(20)}.${'s'.repeat(43)}`, expires_at: new Date(Date.now() + 60_000).toISOString(), action_id: 'payout.destination.add', tier: 'critical', method: 'totp', amr: 'totp', acr: 'mitumba:acr:2', ...over,
})
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const refusal = (r: StepUpRequirement | null = requirement()) => json(403, { error: 'step_up_required', message: 'Confirm it is you, then try again.', ...(r ? { requirement: r } : {}) })

describe('step-up', () => {
  let fetchMock: ReturnType<typeof vi.fn>
  let client: APIClient

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    client = new APIClient({ baseUrl: 'https://api.mitumba.test', token: 'access', tokenStore: new MemoryTokenStore(), maxRetries: 0 })
  })
  afterEach(() => vi.unstubAllGlobals())

  const headerOf = (call: number, name: string): string | null => new Headers((fetchMock.mock.calls[call]![1] as RequestInit).headers).get(name)

  it('opens the handler on step_up_required and retries the request once with the grant', async () => {
    const handler = vi.fn<StepUpHandler>(async () => grant())
    client.setStepUpHandler(handler)
    fetchMock.mockResolvedValueOnce(refusal()).mockResolvedValueOnce(json(200, { ok: true }))
    await expect(client.post('/listings/stores/s1/payout-destinations', { till: '1' })).resolves.toEqual({ ok: true })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler.mock.calls[0]![0]).toMatchObject({ action_id: 'payout.destination.add', tier: 'critical' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(headerOf(0, STEP_UP_GRANT_HEADER)).toBeNull()
    expect(headerOf(1, STEP_UP_GRANT_HEADER)).toBe(grant().grant)
    // The same body goes out again: the grant is bound to it.
    expect((fetchMock.mock.calls[1]![1] as RequestInit).body).toBe((fetchMock.mock.calls[0]![1] as RequestInit).body)
  })

  it('never puts the grant in the URL', async () => {
    client.setStepUpHandler(async () => grant())
    fetchMock.mockResolvedValueOnce(refusal()).mockResolvedValueOnce(json(200, {}))
    await client.post('/x', { a: 1 })
    expect(String(fetchMock.mock.calls[1]![0])).not.toContain(grant().grant)
  })

  it('throws StepUpCancelledError when the person cancels, without a second request', async () => {
    client.setStepUpHandler(async () => null)
    fetchMock.mockResolvedValueOnce(refusal())
    const error = await client.post('/x', {}).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(StepUpCancelledError)
    expect(isStepUpCancelled(error)).toBe(true)
    expect(error).toBeInstanceOf(APIError)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('gives the original error when no handler is installed', async () => {
    fetchMock.mockResolvedValueOnce(refusal())
    await expect(client.post('/x', {})).rejects.toMatchObject({ status: 403, code: 'step_up_required' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('retries only once: a second refusal is the answer', async () => {
    const handler = vi.fn<StepUpHandler>(async () => grant())
    client.setStepUpHandler(handler)
    fetchMock.mockImplementation(async () => refusal())
    await expect(client.post('/x', {})).rejects.toMatchObject({ code: 'step_up_required' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('skips the sheet when asked to, and when the server sent no requirement', async () => {
    const handler = vi.fn<StepUpHandler>(async () => grant())
    client.setStepUpHandler(handler)
    fetchMock.mockResolvedValueOnce(refusal())
    await expect(client.post('/x', {}, { stepUp: false })).rejects.toMatchObject({ code: 'step_up_required' })
    fetchMock.mockResolvedValueOnce(refusal(null))
    await expect(client.post('/x', {})).rejects.toMatchObject({ code: 'step_up_required' })
    expect(handler).not.toHaveBeenCalled()
  })

  it('shares one sheet between concurrent requests for the same action and request', async () => {
    let release: (g: StepUpGrant) => void = () => undefined
    const handler = vi.fn<StepUpHandler>(() => new Promise((resolve) => { release = resolve }))
    client.setStepUpHandler(handler)
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) =>
      new Headers(init.headers).get(STEP_UP_GRANT_HEADER) ? json(200, { ok: true }) : refusal())
    const both = Promise.all([client.post('/x', { a: 1 }), client.post('/x', { a: 1 })])
    await vi.waitFor(() => expect(handler).toHaveBeenCalledTimes(1))
    release(grant())
    await both
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('keeps a session-tier grant in memory and reuses it, then asks again once the server revokes it', async () => {
    const session = grant({ tier: 'session', action_id: 'passkey.register', expires_at: new Date(Date.now() + 300_000).toISOString() })
    const handler = vi.fn<StepUpHandler>(async () => session)
    client.setStepUpHandler(handler)
    const sessionRequirement = requirement({ action_id: 'passkey.register', tier: 'session', request_hash: null, binding: 'session', single_use: false })
    let serverAccepts = true
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) =>
      new Headers(init.headers).get(STEP_UP_GRANT_HEADER) && serverAccepts ? json(200, { ok: true }) : refusal(sessionRequirement))
    await client.post('/auth/passkeys/registration/options', {})
    await client.post('/auth/passkeys/registration/options', {})
    expect(handler).toHaveBeenCalledTimes(1)
    // Revoked on the server: the kept grant is refused, dropped, and the sheet opens again.
    serverAccepts = false
    await expect(client.post('/auth/passkeys/registration/options', {})).rejects.toMatchObject({ code: 'step_up_required' })
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it('does not keep a critical grant', async () => {
    const handler = vi.fn<StepUpHandler>(async () => grant())
    client.setStepUpHandler(handler)
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => (new Headers(init.headers).get(STEP_UP_GRANT_HEADER) ? json(200, {}) : refusal()))
    await client.post('/x', { a: 1 })
    await client.post('/x', { a: 2 })
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it('forgets kept grants on a new session', async () => {
    const session = grant({ tier: 'session', action_id: 'passkey.register', expires_at: new Date(Date.now() + 300_000).toISOString() })
    const handler = vi.fn<StepUpHandler>(async () => session)
    client.setStepUpHandler(handler)
    const r = requirement({ action_id: 'passkey.register', tier: 'session', request_hash: null, binding: 'session', single_use: false })
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => (new Headers(init.headers).get(STEP_UP_GRANT_HEADER) ? json(200, {}) : refusal(r)))
    await client.post('/x', {})
    await client.setSession({ access_token: 'new', refresh_token: 'r' })
    await client.post('/x', {})
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it('gives the handler helpers bound to the requirement', async () => {
    client.setStepUpHandler(async (req, helpers) => {
      await helpers.methods()
      const started = await helpers.start('totp')
      return helpers.verify({ challenge_id: started.challenge_id, code: '123456' })
    })
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      const path = new URL(url).pathname
      if (path === '/auth/step-up/methods') return json(200, { methods: ['totp'] })
      if (path === '/auth/step-up/start') return json(200, { challenge_id: 'c1' })
      if (path === '/auth/step-up/verify') return json(200, grant())
      return new Headers(init.headers).get(STEP_UP_GRANT_HEADER) ? json(200, { ok: true }) : refusal()
    })
    await expect(client.post('/x', { a: 1 })).resolves.toEqual({ ok: true })
    const call = (path: string) => fetchMock.mock.calls.find((c) => new URL(c[0] as string).pathname === path)!
    expect(new URL(call('/auth/step-up/methods')[0] as string).searchParams.get('action_id')).toBe('payout.destination.add')
    expect(JSON.parse((call('/auth/step-up/start')[1] as RequestInit).body as string)).toEqual({ action_id: 'payout.destination.add', request_hash: 'a'.repeat(64), method: 'totp' })
    expect(JSON.parse((call('/auth/step-up/verify')[1] as RequestInit).body as string)).toEqual({ challenge_id: 'c1', code: '123456' })
  })

  it('reads the requirement from an error, and nothing from other errors', () => {
    const error = new APIError(403, { error: 'step_up_required', message: 'm' }, { error: 'step_up_required', requirement: requirement() })
    expect(stepUpRequirementOf(error)).toMatchObject({ action_id: 'payout.destination.add', tier: 'critical', single_use: true })
    expect(stepUpRequirementOf(new APIError(403, { error: 'store_forbidden', message: 'm' }))).toBeNull()
    expect(stepUpRequirementOf(new APIError(403, { error: 'step_up_required', message: 'm' }))).toBeNull()
    expect(stepUpRequirementOf(new Error('x'))).toBeNull()
  })

  it('ends server grants and forgets them on revoke', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { ok: true, revoked: 1 }))
    await new StepUpModule(client).revoke()
    expect(new URL(fetchMock.mock.calls[0]![0] as string).pathname).toBe('/auth/step-up/revoke')
  })

  describe('confirm', () => {
    const sessionGrant = (): StepUpGrant => grant({ tier: 'session', action_id: 'biometric_unlock.enable', expires_at: new Date(Date.now() + 300_000).toISOString() })

    it('opens the sheet for a session action, keeps the grant, and does not ask again', async () => {
      const handler = vi.fn<StepUpHandler>(async () => sessionGrant())
      client.setStepUpHandler(handler)
      fetchMock.mockImplementation(async () => json(200, { action_id: 'biometric_unlock.enable', tier: 'session', methods: ['totp'], sms: { available: false, masked: null, hold: null }, setup_needed: false, locked_for: 0 }))
      const first = await new StepUpModule(client).confirm('biometric_unlock.enable')
      expect(first.grant).toBe(sessionGrant().grant)
      expect(handler.mock.calls[0]![0]).toMatchObject({ action_id: 'biometric_unlock.enable', tier: 'session', request_hash: null, methods: ['totp'] })
      await new StepUpModule(client).confirm('biometric_unlock.enable')
      expect(handler).toHaveBeenCalledTimes(1)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('rejects an action that needs a request, and a missing handler, and a cancelled sheet', async () => {
      fetchMock.mockImplementation(async () => json(200, { action_id: 'shop.close', tier: 'critical', methods: ['totp'] }))
      await expect(new StepUpModule(client).confirm('shop.close')).rejects.toThrow(/handler/)
      client.setStepUpHandler(async () => null)
      await expect(new StepUpModule(client).confirm('shop.close')).rejects.toThrow(/session-tier/)
      fetchMock.mockImplementation(async () => json(200, { action_id: 'biometric_unlock.enable', tier: 'session', methods: ['totp'] }))
      await expect(new StepUpModule(client).confirm('biometric_unlock.enable')).rejects.toBeInstanceOf(StepUpCancelledError)
    })
  })
})
