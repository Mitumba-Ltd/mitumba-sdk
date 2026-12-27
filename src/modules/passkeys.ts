import { APIClient } from '../client'
import type {
  AccountDevice,
  AuthenticationResponseJSON,
  AuthTokens,
  EnableBiometricUnlockInput,
  Passkey,
  PasskeyAuthenticationOptions,
  PasskeyRegistrationOptions,
  RegistrationResponseJSON,
  RequestOptions,
  TwoFactorRequired,
} from '../types'

/**
 * Passkeys as a first sign-in factor (`sdk.auth.passkeys`).
 *
 * The SDK moves the server's JSON; the ceremony itself (`navigator.credentials` on the web, the platform's
 * passkey module on a phone) belongs to the app. Sign in with:
 *
 * ```ts
 * const { attempt_id, options } = await sdk.auth.passkeys.authenticationOptions()
 * const credential = await runCeremony(options)            // app code, usernameless
 * const result = await sdk.auth.passkeys.authenticate(attempt_id, credential)
 * ```
 *
 * Whether to draw the button: `(await sdk.auth.capabilities()).passkey_first_factor === true` and the device
 * supports passkeys.
 */
export class PasskeysApi {
  constructor(private readonly client: APIClient) {}

  /**
   * Start registering a passkey for the signed-in account. Rejects with 403 `step_up_required` unless the
   * session used a second factor in the last 10 minutes, 409 `passkey_limit` at 10 passkeys, 429 when asked too often.
   */
  async registrationOptions(options?: RequestOptions): Promise<PasskeyRegistrationOptions> {
    return this.client.post<PasskeyRegistrationOptions>('/auth/passkeys/registration/options', {}, options)
  }

  /**
   * Finish registering with the credential the device made. `name` labels it (default "Passkey", 1 to 64
   * characters). Rejects with 400 `expired` (start again), 400 `invalid_passkey`, 409 `already_registered`.
   */
  async register(
    registrationId: string,
    credential: RegistrationResponseJSON,
    name?: string,
    options?: RequestOptions,
  ): Promise<Passkey> {
    const result = await this.client.post<{ passkey: Passkey }>(
      '/auth/passkeys/registration/verify',
      { registration_id: registrationId, credential, ...(name === undefined ? {} : { name }) },
      options,
    )
    return result.passkey
  }

  /** Start a sign-in. Public: no session and no account name. */
  async authenticationOptions(options?: RequestOptions): Promise<PasskeyAuthenticationOptions> {
    return this.client.post<PasskeyAuthenticationOptions>('/auth/passkeys/authentication/options', {}, options)
  }

  /**
   * Finish a sign-in with the credential the device made. Returns the session tokens (stored the way `login()`
   * stores them), or a `TwoFactorRequired` challenge when the platform asks the account to answer a second factor
   * after the passkey: narrow with `'requires_2fa' in result` and finish with `verify2FA()`.
   * Rejects with 400 `expired` (start again), 401 `passkey_not_recognised`, 403 `account_suspended`, 429.
   * A passkey sign-in is a full second factor: the session can do everything a password plus second factor can.
   */
  async authenticate(
    attemptId: string,
    credential: AuthenticationResponseJSON,
    input: { remember?: boolean } = {},
    options?: RequestOptions,
  ): Promise<AuthTokens | TwoFactorRequired> {
    const result = await this.client.post<AuthTokens | TwoFactorRequired>(
      '/auth/passkeys/authentication/verify',
      { attempt_id: attemptId, credential, ...(input.remember === undefined ? {} : { remember: input.remember }) },
      options,
    )
    if (typeof result === 'object' && result !== null && 'access_token' in result && 'refresh_token' in result) {
      await this.client.setSession(result)
    }
    return result
  }

  /** The signed-in account's passkeys, oldest first. */
  async list(options?: RequestOptions): Promise<Passkey[]> {
    const result = await this.client.get<{ passkeys: Passkey[] }>('/auth/passkeys', undefined, options)
    return result.passkeys
  }

  /** Rename a passkey (1 to 64 characters). Any signed-in session may do it. */
  async rename(id: string, name: string, options?: RequestOptions): Promise<Passkey> {
    const result = await this.client.patch<{ passkey: Passkey }>(`/auth/passkeys/${encodeURIComponent(id)}`, { name }, options)
    return result.passkey
  }

  /** Remove a passkey. Rejects with 403 `step_up_required` unless the session used a second factor in the last 10 minutes. */
  async remove(id: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/auth/passkeys/${encodeURIComponent(id)}`, undefined, options)
  }
}

/**
 * Devices on the account with biometric unlock switched on (`sdk.auth.devices`).
 *
 * Biometric unlock opens the app on the phone. It is a record, not a credential: it never counts as a second
 * factor, and sensitive actions (payout destination, team, close shop, password or phone change) still ask for
 * a real one. The server ends it on sign-out, remote sign-out, password change and phone change.
 */
export class DevicesApi {
  constructor(private readonly client: APIClient) {}

  /** Devices with unlock on for this account. */
  async list(options?: RequestOptions): Promise<AccountDevice[]> {
    const result = await this.client.get<{ devices: AccountDevice[] }>('/auth/devices', undefined, options)
    return result.devices
  }

  /**
   * Switch unlock on for this device. Rejects with 403 `step_up_required` unless the session used a second
   * factor in the last 5 minutes (a passkey sign-in counts).
   */
  async enableBiometricUnlock(input: EnableBiometricUnlockInput, options?: RequestOptions): Promise<AccountDevice> {
    const result = await this.client.post<{ device: AccountDevice }>('/auth/devices/biometric-unlock', input, options)
    return result.device
  }

  /** Switch unlock off for this device. 404 `not_found` when it was not on. */
  async disableBiometricUnlock(app: EnableBiometricUnlockInput['app'], deviceId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/auth/devices/biometric-unlock/${encodeURIComponent(app)}/${encodeURIComponent(deviceId)}`, undefined, options)
  }
}
