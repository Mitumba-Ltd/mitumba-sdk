import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient, APIError, isIdempotencyInProgress, isIdempotencyKeyReused, isStaleListingEdit } from '../client'
import { createIdempotencyKey } from '../idempotency'
import { AppModule } from './app'
import { PushModule } from './push'

describe('PushModule and AppModule', () => {
  let api: APIClient
  beforeEach(() => { api = new APIClient({ baseUrl: 'https://api.mitumba.test' }) })
  afterEach(() => vi.restoreAllMocks())

  it('registerDevice posts the snake_case body and leaves out what is not set', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ ok: true, id: 'd1', replaced: false })
    await new PushModule(api).registerDevice({ app: 'seller', deviceId: 'install-0001', platform: 'android', expoPushToken: 'ExponentPushToken[abcdefgh]' })
    expect(post).toHaveBeenCalledWith('/notify/push/devices', { app: 'seller', device_id: 'install-0001', platform: 'android', expo_push_token: 'ExponentPushToken[abcdefgh]' }, undefined)
    await new PushModule(api).registerDevice({ app: 'buyer', deviceId: 'install-0002', platform: 'ios', expoPushToken: 'ExponentPushToken[abcdefgh]', nativePushToken: 'apns-token-1', nativePushTokenType: 'apns', appVersion: '1.2.0' })
    expect(post).toHaveBeenLastCalledWith('/notify/push/devices', expect.objectContaining({ native_push_token: 'apns-token-1', native_push_token_type: 'apns', app_version: '1.2.0' }), undefined)
  })

  it('unregisterDevice deletes by device id with the app', async () => {
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ ok: true, removed: true })
    await new PushModule(api).unregisterDevice({ app: 'seller', deviceId: 'install-0001' })
    expect(del).toHaveBeenCalledWith('/notify/push/devices/install-0001?app=seller', undefined, undefined)
  })

  it('reply posts the token and body', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ ok: true, message_id: 'm1' })
    await new PushModule(api).reply({ token: 'a.b', body: 'On its way' })
    expect(post).toHaveBeenCalledWith('/notify/push/reply', { token: 'a.b', body: 'On its way' }, undefined)
  })

  it('updatePolicy reads the public policy', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({})
    await new AppModule(api).updatePolicy({ app: 'seller', platform: 'ios', version: '1.2.0' })
    expect(get).toHaveBeenCalledWith('/auth/app-update-policy', { app: 'seller', platform: 'ios', version: '1.2.0' }, undefined)
  })
})

describe('idempotency and If-Match options', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends Idempotency-Key and a quoted If-Match, and reuses them on a network retry', async () => {
    const seen: Headers[] = []
    let calls = 0
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      seen.push(new Headers(init.headers))
      calls += 1
      return calls === 1 ? new Response('{}', { status: 503 }) : Response.json({ ok: true })
    }))
    const api = new APIClient({ baseUrl: 'https://api.mitumba.test', token: 'x.y.z', maxRetries: 2 })
    await api.put('/listings/l1', { price: 10 }, { idempotencyKey: 'key-aaaa-0001', ifMatch: '2026-12-27T10:00:00.000Z' })
    expect(seen).toHaveLength(2)
    for (const headers of seen) {
      expect(headers.get('Idempotency-Key')).toBe('key-aaaa-0001')
      expect(headers.get('If-Match')).toBe('"2026-12-27T10:00:00.000Z"')
    }
    await api.put('/listings/l1', {}, { ifMatch: 'W/"abc"' })
    expect(seen.at(-1)!.get('If-Match')).toBe('W/"abc"')
    expect(seen.at(-1)!.get('Idempotency-Key')).toBeNull()
  })

  it('does not refresh a session before the Reply action', async () => {
    const fetchMock = vi.fn(async () => Response.json({ ok: true, message_id: null }))
    vi.stubGlobal('fetch', fetchMock)
    const expired = `h.${btoa(JSON.stringify({ exp: 1 }))}.s`
    const api = new APIClient({ baseUrl: 'https://api.mitumba.test', token: expired, refreshToken: 'r' })
    await new PushModule(api).reply({ token: 'a.b', body: 'hi' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('narrows the error guards', () => {
    expect(isIdempotencyKeyReused(new APIError(422, { error: 'idempotency_key_reused', message: 'x' }))).toBe(true)
    expect(isIdempotencyKeyReused(new APIError(409, { error: 'idempotency_key_reused', message: 'x' }))).toBe(false)
    expect(isIdempotencyKeyReused(new Error('x'))).toBe(false)
    expect(isIdempotencyInProgress(new APIError(409, { error: 'idempotency_in_progress', message: 'x' }))).toBe(true)
    expect(isIdempotencyInProgress(new APIError(409, { error: 'other', message: 'x' }))).toBe(false)
    const stale = new APIError(409, { error: 'listing_changed', message: 'x' }, { error: 'listing_changed', message: 'x', server_copy: { id: 'l1' } })
    expect(isStaleListingEdit(stale)).toBe(true)
    expect(isStaleListingEdit(new APIError(409, { error: 'listing_changed', message: 'x' }, { error: 'listing_changed' }))).toBe(false)
    expect(isStaleListingEdit(new APIError(409, { error: 'other', message: 'x' }))).toBe(false)
    expect(isStaleListingEdit('no')).toBe(false)
  })

  it('makes distinct keys that fit the header rule, with or without randomUUID', () => {
    const rule = /^[A-Za-z0-9._:-]{8,200}$/u
    expect(createIdempotencyKey()).toMatch(rule)
    vi.stubGlobal('crypto', { getRandomValues: (a: Uint8Array) => { a.fill(7); return a } })
    expect(createIdempotencyKey()).toBe('07070707-0707-4707-8707-070707070707')
    vi.stubGlobal('crypto', undefined)
    const a = createIdempotencyKey()
    expect(a).toMatch(rule)
    expect(a).toMatch(/^[0-9a-f-]{36}$/u)
  })
})
