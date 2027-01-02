import { describe, it, expect, vi, afterEach } from 'vitest'
import { APIClient } from '../client'
import { MemoryTokenStore } from '../token-store'
import { AuthModule } from './auth'

const tokens = { token: 't', refreshToken: 'r', expires_in: 900 }

function setup(appId?: string) {
  const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => tokens }) as Response)
  globalThis.fetch = fetchMock as unknown as typeof fetch
  const client = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore(), appId })
  return { auth: new AuthModule(client), sentHeaders: (call = 0) => (fetchMock.mock.calls[call] as unknown as [string, RequestInit])[1].headers as Headers, fetchMock }
}

afterEach(() => vi.restoreAllMocks())

describe('appId', () => {
  it('is sent as X-Mitumba-App on login and on the second-step sign-in', async () => {
    const { auth, sentHeaders } = setup('seller')
    await auth.login({ email: 'a@example.com', password: 'x' })
    await auth.verify2FA({ token: 'p', code: '123456' } as never)
    expect(sentHeaders(0).get('X-Mitumba-App')).toBe('seller')
    expect(sentHeaders(1).get('X-Mitumba-App')).toBe('seller')
  })

  it('is not sent when the client has no appId', async () => {
    const { auth, sentHeaders } = setup()
    await auth.login({ email: 'a@example.com', password: 'x' })
    expect(sentHeaders().has('X-Mitumba-App')).toBe(false)
  })

  it('is not sent on other calls', async () => {
    const { auth, sentHeaders } = setup('buyer')
    await auth.sendOtp({ phone: '+254700000000' } as never)
    expect(sentHeaders().has('X-Mitumba-App')).toBe(false)
  })

  it.each(['', 'Seller', 'has space', 'a'.repeat(41), 'x\r\ny'])('drops the invalid value %j without throwing', async (bad) => {
    const { auth, sentHeaders } = setup(bad)
    await auth.login({ email: 'a@example.com', password: 'x' })
    expect(sentHeaders().has('X-Mitumba-App')).toBe(false)
  })

  it('accepts the 40-character limit and the allowed characters', async () => {
    const id = `a_1-${'z'.repeat(36)}`
    const { auth, sentHeaders } = setup(id)
    await auth.login({ email: 'a@example.com', password: 'x' })
    expect(sentHeaders().get('X-Mitumba-App')).toBe(id)
  })

  it('cannot be overridden per request, whatever the case of the header name', async () => {
    const { auth, sentHeaders } = setup('seller')
    await auth.login({ email: 'a@example.com', password: 'x' }, { headers: { 'x-mitumba-app': 'admin', 'X-Other': '1' } })
    expect(sentHeaders().get('X-Mitumba-App')).toBe('seller')
    expect(sentHeaders().get('X-Other')).toBe('1')
  })
})
