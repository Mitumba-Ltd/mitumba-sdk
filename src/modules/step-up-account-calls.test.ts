import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MitumbaClient } from '../index'
import { MemoryTokenStore } from '../token-store'
import { STEP_UP_GRANT_HEADER } from '../client'
import { isStepUpCancelled } from './step-up'
import type { StepUpGrant, StepUpHandler, StepUpRequirement } from '../types/step-up'

// Every account call that the server may ask the person to confirm (ADR-052): the SDK opens the app's sheet with the right action,
// and retries that one request once with the grant, the same method, path and body. A closed sheet ends the call without a retry.

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const requirementFor = (action: string, tier: StepUpRequirement['tier']): StepUpRequirement => ({
  action_id: action as StepUpRequirement['action_id'], tier, max_age_seconds: 60, single_use: tier === 'critical', binding: tier === 'session' ? 'session' : 'request',
  request_hash: tier === 'session' ? null : 'a'.repeat(64), methods: ['passkey', 'totp'], summary: 'Confirm', 
})
const grantFor = (action: string, tier: StepUpGrant['tier']): StepUpGrant => ({ grant: `${'g'.repeat(20)}.${'s'.repeat(43)}`, expires_at: new Date(Date.now() + 60_000).toISOString(), action_id: action, tier, method: 'totp', amr: 'totp', acr: 'mitumba:acr:2' }) as StepUpGrant

type Sdk = MitumbaClient
interface Case { name: string; action: string; tier: StepUpRequirement['tier']; method: string; path: string; body?: unknown; call: (sdk: Sdk) => Promise<unknown> }

const CASES: Case[] = [
  { name: 'settings.changePassword', action: 'account.password.change', tier: 'fresh', method: 'POST', path: '/auth/change-password', body: { current_password: 'old', new_password: 'a-new-password' }, call: (s) => s.settings.changePassword({ current_password: 'old', new_password: 'a-new-password' }) },
  { name: 'settings.setup2FA', action: 'second_factor.add', tier: 'session', method: 'POST', path: '/auth/2fa/setup', call: (s) => s.settings.setup2FA() },
  { name: 'settings.add2FAMethod', action: 'second_factor.add', tier: 'session', method: 'POST', path: '/auth/2fa/methods', body: { type: 'totp' }, call: (s) => s.settings.add2FAMethod({ type: 'totp' }) },
  { name: 'settings.startPasskeyRegistration', action: 'second_factor.add', tier: 'session', method: 'POST', path: '/auth/2fa/methods', body: { type: 'passkey' }, call: (s) => s.settings.startPasskeyRegistration() },
  { name: 'settings.disable2FA', action: 'second_factor.disable', tier: 'critical', method: 'POST', path: '/auth/2fa/disable', body: { code: '123456' }, call: (s) => s.settings.disable2FA('123456') },
  { name: 'settings.delete2FA', action: 'second_factor.disable', tier: 'critical', method: 'DELETE', path: '/auth/2fa', body: { code: '123456' }, call: (s) => s.settings.delete2FA('123456') },
  { name: 'settings.disable2FAMethod', action: 'second_factor.disable', tier: 'critical', method: 'POST', path: '/auth/2fa/methods/m1/disable', body: { code: '123456' }, call: (s) => s.settings.disable2FAMethod('m1', '123456') },
  { name: 'settings.delete2FAMethod', action: 'second_factor.disable', tier: 'critical', method: 'DELETE', path: '/auth/2fa/methods/m1', body: { code: '123456' }, call: (s) => s.settings.delete2FAMethod('m1', '123456') },
  { name: 'auth.regenerateBackupCodes', action: 'backup_codes.regenerate', tier: 'critical', method: 'POST', path: '/auth/2fa/backup-codes/regenerate', body: { current_password: 'pw' }, call: (s) => s.auth.regenerateBackupCodes('pw') },
  { name: 'settings.unlinkAccount', action: 'linked.unlink', tier: 'fresh', method: 'DELETE', path: '/auth/linked-accounts/google', call: (s) => s.settings.unlinkAccount('google') },
  { name: 'oauth.revokeConsent', action: 'consent.revoke', tier: 'fresh', method: 'DELETE', path: '/auth/oauth/consent/client-1', call: (s) => s.oauth.revokeConsent('client-1') },
  { name: 'settings.requestDataExport', action: 'privacy.export.request', tier: 'fresh', method: 'POST', path: '/auth/privacy/export', call: (s) => s.settings.requestDataExport() },
  { name: 'auth.requestAccountDeletion', action: 'account.delete.request', tier: 'critical', method: 'POST', path: '/auth/account/deletion-request', call: (s) => s.auth.requestAccountDeletion() },
  { name: 'settings.updateProfile (phone)', action: 'account.phone.change', tier: 'critical', method: 'PUT', path: '/auth/me', body: { phone: '+254711111111' }, call: (s) => s.settings.updateProfile({ phone: '+254711111111' }) },
  { name: 'auth.confirmPhoneCode', action: 'account.phone.change', tier: 'critical', method: 'POST', path: '/auth/phone/verify/confirm', body: { phone: '+254711111111', code: '123456' }, call: (s) => s.auth.confirmPhoneCode('+254711111111', '123456') },
  { name: 'auth.changeEmail', action: 'account.email.change', tier: 'critical', method: 'POST', path: '/auth/email/change', body: { new_email: 'new@example.com' }, call: (s) => s.auth.changeEmail({ new_email: 'new@example.com' }) },
  { name: 'settings.revokeAllSessions', action: 'session.revoke_all', tier: 'session', method: 'POST', path: '/auth/sessions/revoke-all', call: (s) => s.settings.revokeAllSessions() },
]

describe('the account calls the server may ask to confirm', () => {
  let fetchMock: ReturnType<typeof vi.fn>
  let sdk: Sdk
  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    sdk = new MitumbaClient({ baseUrl: 'https://api.mitumba.test', token: 'access', tokenStore: new MemoryTokenStore(), maxRetries: 0 })
  })
  afterEach(() => vi.unstubAllGlobals())

  it.each(CASES)('$name opens the sheet for $action and retries once with the grant and the same request', async (c) => {
    const handler = vi.fn<StepUpHandler>(async () => grantFor(c.action, c.tier))
    sdk.stepUp.setHandler(handler)
    fetchMock
      .mockResolvedValueOnce(json(403, { error: 'step_up_required', message: 'Confirm it is you, then try again.', requirement: requirementFor(c.action, c.tier) }))
      .mockResolvedValueOnce(json(200, { ok: true }))
    await c.call(sdk)
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler.mock.calls[0]![0]).toMatchObject({ action_id: c.action, tier: c.tier })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [first, second] = fetchMock.mock.calls as Array<[string, RequestInit]>
    for (const call of [first, second]) {
      expect(new URL(String(call[0])).pathname).toBe(c.path)
      expect(call[1].method).toBe(c.method)
    }
    expect(new Headers(first[1].headers).get(STEP_UP_GRANT_HEADER)).toBeNull()
    expect(new Headers(second[1].headers).get(STEP_UP_GRANT_HEADER)).toBe(grantFor(c.action, c.tier).grant)
    expect(second[1].body).toBe(first[1].body)
    if (c.body !== undefined) expect(JSON.parse(String(second[1].body))).toMatchObject(c.body as Record<string, unknown>)
  })

  it.each(CASES)('$name ends with StepUpCancelledError and no second request when the sheet is closed', async (c) => {
    sdk.stepUp.setHandler(async () => null)
    fetchMock.mockResolvedValueOnce(json(403, { error: 'step_up_required', requirement: requirementFor(c.action, c.tier) }))
    const error = await c.call(sdk).catch((e: unknown) => e)
    expect(isStepUpCancelled(error)).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it.each(CASES)('$name gives the plain refusal to an app with no sheet', async (c) => {
    fetchMock.mockResolvedValueOnce(json(403, { error: 'step_up_required', requirement: requirementFor(c.action, c.tier) }))
    await expect(c.call(sdk)).rejects.toMatchObject({ status: 403, code: 'step_up_required' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
