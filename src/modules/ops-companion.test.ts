import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient, APIError } from '../client'
import { MitumbaClient } from '../index'
import { IamModule } from './iam'
import { OpsCompanionModule, normaliseOpsCode, opsCompanionMessages } from './ops-companion'

describe('OpsCompanionModule', () => {
  let client: APIClient
  let ops: OpsCompanionModule
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    ops = new OpsCompanionModule(client)
  })

  it('names the strings a device signs and normalises typed codes', () => {
    expect(opsCompanionMessages.link('7KQ4M2XD')).toBe('mitumba-ops-link.7KQ4M2XD')
    expect(opsCompanionMessages.refresh('d1', 'n')).toBe('mitumba-ops-refresh.d1.n')
    expect(normaliseOpsCode(' 7kq4-m2xd ')).toBe('7KQ4M2XD')
  })

  it('runs the operator side of linking', async () => {
    const post = vi.spyOn(client, 'post').mockResolvedValue({ ok: true })
    await ops.startLink({ proof: 'p' })
    expect(post).toHaveBeenLastCalledWith('/auth/iam/ops-companion/link/start', { proof: 'p' }, undefined)
    await ops.verifyLinkEmail('a/1', { code: '123456' })
    expect(post).toHaveBeenLastCalledWith('/auth/iam/ops-companion/link/a%2F1/verify-email', { code: '123456' }, undefined)
    await ops.renewLink('a1')
    expect(post).toHaveBeenLastCalledWith('/auth/iam/ops-companion/link/a1/renew', undefined, undefined)

    const get = vi.spyOn(client, 'get').mockResolvedValue({ status: 'pending' })
    await expect(ops.waitForLink('a1')).resolves.toEqual({ status: 'pending' })
    expect(get).toHaveBeenLastCalledWith('/auth/iam/ops-companion/link/a1', undefined, undefined)
    get.mockResolvedValue({ data: [], limit: 3 })
    await expect(ops.listDevices()).resolves.toEqual({ data: [], limit: 3 })
    expect(get).toHaveBeenLastCalledWith('/auth/iam/ops-companion/devices', undefined, undefined)

    const del = vi.spyOn(client, 'delete').mockResolvedValue(undefined)
    await expect(ops.cancelLink('a1')).resolves.toBeUndefined()
    expect(del).toHaveBeenLastCalledWith('/auth/iam/ops-companion/link/a1', undefined, undefined)
    await expect(ops.unlinkDevice('d 1', { proof: 'p' })).resolves.toBeUndefined()
    expect(del).toHaveBeenLastCalledWith('/auth/iam/ops-companion/devices/d%201', { proof: 'p' }, undefined)
  })

  it('runs the device side', async () => {
    const post = vi.spyOn(client, 'post').mockResolvedValue({ ok: true })
    const link = { token: 't', public_key: 'k', signature: 's', name: 'Pixel 8', remember: true }
    await ops.linkDevice(link)
    expect(post).toHaveBeenLastCalledWith('/auth/ops-companion/devices', link, undefined)
    await ops.refreshNonce({ device_id: 'd1', refresh_token: 'r' })
    expect(post).toHaveBeenLastCalledWith('/auth/ops-companion/session/nonce', { device_id: 'd1', refresh_token: 'r' }, undefined)
    await ops.refresh({ device_id: 'd1', refresh_token: 'r', nonce: 'n', signature: 's' })
    expect(post).toHaveBeenLastCalledWith('/auth/ops-companion/session/refresh', { device_id: 'd1', refresh_token: 'r', nonce: 'n', signature: 's' }, undefined)

    const get = vi.spyOn(client, 'get').mockResolvedValue({ account: {}, device: {} })
    await ops.me()
    expect(get).toHaveBeenLastCalledWith('/auth/ops-companion/me', undefined, undefined)
    const patch = vi.spyOn(client, 'patch').mockResolvedValue({ device: {} })
    await ops.updateDevice({ remember: false })
    expect(patch).toHaveBeenLastCalledWith('/auth/ops-companion/devices/me', { remember: false }, undefined)
    const del = vi.spyOn(client, 'delete').mockResolvedValue(undefined)
    await expect(ops.signOut()).resolves.toBeUndefined()
    expect(del).toHaveBeenLastCalledWith('/auth/ops-companion/devices/me', undefined, undefined)
  })

  it('passes API errors through', async () => {
    vi.spyOn(client, 'post').mockRejectedValue(new APIError(410, { error: 'link_expired', message: 'Expired.' }))
    await expect(ops.linkDevice({ code: 'X', public_key: 'k', signature: 's', name: 'n', remember: false })).rejects.toMatchObject({ status: 410 })
  })

  it('reads the device timeline, one alert, and marks it seen', async () => {
    const get = vi.spyOn(client, 'get').mockResolvedValue({ data: [], next_cursor: null, limit: 200 })
    await ops.listAlerts()
    expect(get).toHaveBeenLastCalledWith('/notify/ops/alerts', { cursor: undefined, kind: undefined, unseen: undefined }, undefined)
    await ops.listAlerts({ cursor: 'c|1', unseen: true, kind: 'payout_approval' })
    expect(get).toHaveBeenLastCalledWith('/notify/ops/alerts', { cursor: 'c|1', kind: 'payout_approval', unseen: '1' }, undefined)
    await ops.getAlert('a/1')
    expect(get).toHaveBeenLastCalledWith('/notify/ops/alerts/a%2F1', undefined, undefined)
    const post = vi.spyOn(client, 'post').mockResolvedValue({ already_seen: false })
    await expect(ops.markAlertSeen('a1', { via: 'push_tap' })).resolves.toEqual({ already_seen: false })
    expect(post).toHaveBeenLastCalledWith('/notify/ops/alerts/a1/seen', { via: 'push_tap' }, undefined)
    await ops.markAlertSeen('a 2')
    expect(post).toHaveBeenLastCalledWith('/notify/ops/alerts/a%202/seen', {}, undefined)
  })

  it('reads and changes alert preferences on the device and in the console', async () => {
    const get = vi.spyOn(client, 'get').mockResolvedValue({ preferences: {} })
    const patch = vi.spyOn(client, 'patch').mockResolvedValue({ preferences: {} })
    const input = { kinds: { library_routine: true }, quiet_hours: { enabled: true, start: '22:00', end: '07:00', time_zone: 'Africa/Nairobi' } }
    await ops.getAlertPreferences()
    expect(get).toHaveBeenLastCalledWith('/notify/ops/preferences', undefined, undefined)
    await ops.updateAlertPreferences(input)
    expect(patch).toHaveBeenLastCalledWith('/notify/ops/preferences', input, undefined)
    await ops.getConsoleAlertPreferences()
    expect(get).toHaveBeenLastCalledWith('/notify/ops/console/preferences', undefined, undefined)
    await ops.updateConsoleAlertPreferences({ kinds: { test: true } })
    expect(patch).toHaveBeenLastCalledWith('/notify/ops/console/preferences', { kinds: { test: true } }, undefined)
  })

  it('reads alert history and marks an alert seen in the console', async () => {
    const get = vi.spyOn(client, 'get').mockResolvedValue({ data: [], next_cursor: null })
    await ops.listAlertHistory()
    expect(get).toHaveBeenLastCalledWith('/notify/ops/console/alerts', { recipient: undefined, event_id: undefined, cursor: undefined }, undefined)
    await ops.listAlertHistory({ recipient: 'iam:abc', event_id: 'e1', cursor: 'c' })
    expect(get).toHaveBeenLastCalledWith('/notify/ops/console/alerts', { recipient: 'iam:abc', event_id: 'e1', cursor: 'c' }, undefined)
    const post = vi.spyOn(client, 'post').mockResolvedValue({ already_seen: true })
    await ops.markAlertSeenInConsole('a/1')
    expect(post).toHaveBeenLastCalledWith('/notify/ops/console/alerts/a%2F1/seen', {}, undefined)
  })

  it('passes alert errors through', async () => {
    vi.spyOn(client, 'patch').mockRejectedValue(new APIError(409, { error: 'kind_locked', message: 'Locked.' }))
    await expect(ops.updateAlertPreferences({ kinds: { payout_approval: false } })).rejects.toMatchObject({ status: 409 })
    vi.spyOn(client, 'get').mockRejectedValue(new APIError(401, { error: 'device_revoked', message: 'Gone.' }))
    await expect(ops.listAlerts()).rejects.toMatchObject({ status: 401 })
  })

  it('is on the client', () => {
    expect(new MitumbaClient({ baseUrl: 'https://api.mitumba.test' }).opsCompanion).toBeInstanceOf(OpsCompanionModule)
  })
})

describe('IamModule step-up', () => {
  it('starts and finishes a passkey check', async () => {
    const client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const iam = new IamModule(client)
    const post = vi.spyOn(client, 'post').mockResolvedValue({ proof: 'p', expires_at: 't' })
    await iam.stepUpPasskeyStart({ purpose: 'ops_link' })
    expect(post).toHaveBeenLastCalledWith('/auth/iam/step-up/passkey/start', { purpose: 'ops_link' }, undefined)
    const credential = { id: 'c' } as never
    await expect(iam.stepUpPasskeyFinish({ purpose: 'ops_unlink', credential })).resolves.toEqual({ proof: 'p', expires_at: 't' })
    expect(post).toHaveBeenLastCalledWith('/auth/iam/step-up/passkey/finish', { purpose: 'ops_unlink', credential }, undefined)
  })
})
