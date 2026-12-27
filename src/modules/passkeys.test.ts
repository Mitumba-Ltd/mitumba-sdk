import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import { AuthModule } from './auth'
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '../types'

const assertion: AuthenticationResponseJSON = { id: 'c1', rawId: 'c1', type: 'public-key', response: { clientDataJSON: 'a', authenticatorData: 'b', signature: 'c', userHandle: 'd' } }
const attestation: RegistrationResponseJSON = { id: 'c1', rawId: 'c1', type: 'public-key', response: { clientDataJSON: 'a', attestationObject: 'b' } }
const passkey = { id: 'p1', name: 'Phone', created_at: 't', last_used_at: null, transports: ['internal'], device_type: 'multi_device', backed_up: true }

describe('auth.passkeys', () => {
  let client: APIClient
  let auth: AuthModule

  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    vi.spyOn(client, 'post').mockResolvedValue(undefined)
    vi.spyOn(client, 'get').mockResolvedValue(undefined)
    vi.spyOn(client, 'patch').mockResolvedValue(undefined)
    vi.spyOn(client, 'delete').mockResolvedValue(undefined)
    vi.spyOn(client, 'setSession').mockResolvedValue(undefined)
    auth = new AuthModule(client)
  })

  it('starts registration', async () => {
    const response = { registration_id: 'r1', options: { challenge: 'x' }, expires_in: 120 }
    vi.mocked(client.post).mockResolvedValueOnce(response)
    expect(await auth.passkeys.registrationOptions()).toEqual(response)
    expect(client.post).toHaveBeenCalledWith('/auth/passkeys/registration/options', {}, undefined)
  })

  it('finishes registration and returns the passkey, with or without a name', async () => {
    vi.mocked(client.post).mockResolvedValue({ passkey })
    expect(await auth.passkeys.register('r1', attestation, 'Phone')).toEqual(passkey)
    expect(client.post).toHaveBeenLastCalledWith('/auth/passkeys/registration/verify', { registration_id: 'r1', credential: attestation, name: 'Phone' }, undefined)
    await auth.passkeys.register('r1', attestation)
    expect(client.post).toHaveBeenLastCalledWith('/auth/passkeys/registration/verify', { registration_id: 'r1', credential: attestation }, undefined)
  })

  it('starts a sign-in with no account named', async () => {
    const response = { attempt_id: 'a1', options: { challenge: 'x' }, expires_in: 120 }
    vi.mocked(client.post).mockResolvedValueOnce(response)
    expect(await auth.passkeys.authenticationOptions()).toEqual(response)
    expect(client.post).toHaveBeenCalledWith('/auth/passkeys/authentication/options', {}, undefined)
  })

  it('stores the session a passkey sign-in returns', async () => {
    const tokens = { access_token: 'a', refresh_token: 'r', expires_in: 900 }
    vi.mocked(client.post).mockResolvedValueOnce(tokens)
    expect(await auth.passkeys.authenticate('a1', assertion, { remember: false })).toEqual(tokens)
    expect(client.post).toHaveBeenCalledWith('/auth/passkeys/authentication/verify', { attempt_id: 'a1', credential: assertion, remember: false }, undefined)
    expect(client.setSession).toHaveBeenCalledWith(tokens)
  })

  it('returns a second-factor challenge without storing a session', async () => {
    const challenge = { requires_2fa: true, temp_token: 't', methods: [] }
    vi.mocked(client.post).mockResolvedValueOnce(challenge)
    expect(await auth.passkeys.authenticate('a1', assertion)).toEqual(challenge)
    expect(client.setSession).not.toHaveBeenCalled()
  })

  it('lists, renames and removes', async () => {
    vi.mocked(client.get).mockResolvedValueOnce({ passkeys: [passkey] })
    expect(await auth.passkeys.list()).toEqual([passkey])
    expect(client.get).toHaveBeenCalledWith('/auth/passkeys', undefined, undefined)

    vi.mocked(client.patch).mockResolvedValueOnce({ passkey: { ...passkey, name: 'Work' } })
    expect((await auth.passkeys.rename('p 1', 'Work')).name).toBe('Work')
    expect(client.patch).toHaveBeenCalledWith('/auth/passkeys/p%201', { name: 'Work' }, undefined)

    vi.mocked(client.delete).mockResolvedValueOnce({ ok: true })
    expect(await auth.passkeys.remove('p1')).toEqual({ ok: true })
    expect(client.delete).toHaveBeenCalledWith('/auth/passkeys/p1', undefined, undefined)
  })
})

describe('auth.devices', () => {
  it('lists, enables and disables biometric unlock', async () => {
    const client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const auth = new AuthModule(client)
    const device = { device_id: 'device-0001', app: 'seller', device_name: null, biometric_unlock: { enabled: true, enabled_at: 't', step_up_strength: 'totp', step_up_at: 't' } }
    vi.spyOn(client, 'get').mockResolvedValueOnce({ devices: [device] })
    expect(await auth.devices.list()).toEqual([device])
    expect(client.get).toHaveBeenCalledWith('/auth/devices', undefined, undefined)

    vi.spyOn(client, 'post').mockResolvedValueOnce({ device })
    expect(await auth.devices.enableBiometricUnlock({ device_id: 'device-0001', app: 'seller' })).toEqual(device)
    expect(client.post).toHaveBeenCalledWith('/auth/devices/biometric-unlock', { device_id: 'device-0001', app: 'seller' }, undefined)

    vi.spyOn(client, 'delete').mockResolvedValueOnce({ ok: true })
    await auth.devices.disableBiometricUnlock('seller', 'device-0001')
    expect(client.delete).toHaveBeenCalledWith('/auth/devices/biometric-unlock/seller/device-0001', undefined, undefined)
  })
})
