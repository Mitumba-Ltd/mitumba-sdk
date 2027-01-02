import { APIClient } from '../client'
import { DevicesApi, PasskeysApi } from './passkeys'
import type {
  RegisterInput,
  LoginInput,
  SendOtpInput,
  VerifyOtpInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  CompleteOnboardingInput,
  Verify2FAInput,
  TwoFactorRequired,
  BecomeSellerInput,
  BecomeBaleSellerInput,
  PublicKeyCredentialRequestOptionsJSON,
  AuthenticationResponseJSON,
  UserProfile,
  AuthTokens,
  PhoneCodeSent,
  PhoneCodeConfirmed,
  MessageResponse,
  RequestAccountDeletionInput,
  RequestOptions,
  InviteClaim,
  InviteLink,
  InviteList,
  ListInvitesParams,
  AuthCapabilities,
  RegenerateBackupCodesResult,
  RequestRecoveryInput,
  RequestRecoveryResult,
  RecoveryStatusResult,
  CompleteRecoveryResult,
  AdminRecoveryRequest,
  AdminRecoveryEvent,
  RootSetupInput,
  RootSetupResult,
  ChangeEmailInput,
  ChangeEmailResult,
  ConfirmEmailChangeResult,
  EmailChangeStatus,
  SecurityActivityParams,
  SecurityActivityPage,
} from '../types'

function isAuthTokens(result: unknown): result is AuthTokens {
  return typeof result === 'object' && result !== null && 'access_token' in result && 'refresh_token' in result
}

export class AuthModule {
  /** Passkeys as a first sign-in factor: register, sign in, list, rename, remove. */
  readonly passkeys: PasskeysApi
  /** Devices on the account that have biometric unlock switched on. */
  readonly devices: DevicesApi

  constructor(private readonly client: APIClient) {
    this.passkeys = new PasskeysApi(client)
    this.devices = new DevicesApi(client)
  }

  /**
   * Register a new account.
   * If using EmailRegisterInput, returns AuthTokens (auto-persisted).
   * If using PhoneRegisterInput, returns MessageResponse (OTP sent).
   */
  async register(input: RegisterInput, options?: RequestOptions): Promise<AuthTokens | MessageResponse> {
    const result = await this.client.post<AuthTokens | MessageResponse>('/auth/register', input, options)
    if (isAuthTokens(result)) {
      await this.client.setSession(result)
    }
    return result
  }

  /**
   * Log in to an existing account.
   * If using EmailLoginInput, returns AuthTokens (auto-persisted) or TwoFactorRequired.
   * If using PhoneLoginInput, returns MessageResponse (OTP sent).
   */
  async login(input: LoginInput, options?: RequestOptions): Promise<AuthTokens | MessageResponse | TwoFactorRequired> {
    const result = await this.client.post<AuthTokens | MessageResponse | TwoFactorRequired>('/auth/login', input, this.client.withAppId(options))
    if (isAuthTokens(result)) {
      await this.client.setSession(result)
    }
    return result
  }

  /**
   * Send an OTP code to a phone number.
   */
  async sendOtp(input: SendOtpInput, options?: RequestOptions): Promise<MessageResponse> {
    return this.client.post<MessageResponse>('/auth/otp/send', input, options)
  }

  /**
   * Verify a phone OTP code.
   *
   * Returns the session tokens (auto-persisted) for an account without a second factor. An account
   * with 2FA gets a `TwoFactorRequired` challenge instead, exactly like `login()`: complete it with
   * `verify2FA()` or the passkey ceremony. Narrow with `'requires_2fa' in result`.
   */
  async verifyOtp(input: VerifyOtpInput, options?: RequestOptions): Promise<AuthTokens | TwoFactorRequired> {
    const result = await this.client.post<AuthTokens | TwoFactorRequired>('/auth/otp/verify', input, options)
    if (isAuthTokens(result)) await this.client.setSession(result)
    return result
  }

  /**
   * Send a six-digit verification code by SMS to a phone number, in any accepted Kenyan format.
   * Rejects with 409 `phone_in_use` when another account has the number verified, and with 429
   * `rate_limited` (with `retry_after`) when too many codes were requested.
   */
  async sendPhoneCode(phone: string, options?: RequestOptions): Promise<PhoneCodeSent> {
    return this.client.post<PhoneCodeSent>('/auth/phone/verify/send', { phone }, options)
  }

  /**
   * Confirm the code sent to a phone number and mark that number as the account's verified phone.
   * Rejects with 400 `invalid_code` (with `attempts_left`), 410 `code_expired` or 429 `too_many_attempts`.
   */
  async confirmPhoneCode(phone: string, code: string, options?: RequestOptions): Promise<PhoneCodeConfirmed> {
    return this.client.post<PhoneCodeConfirmed>('/auth/phone/verify/confirm', { phone, code }, options)
  }

  /**
   * Send a step-up code by SMS to the account's verified phone. Rejects with 409 `no_verified_phone`,
   * or 403 `phone_recently_changed` within 7 days of a phone change.
   */
  async sendStepUpSms(options?: RequestOptions): Promise<PhoneCodeSent> {
    return this.client.post<PhoneCodeSent>('/auth/step-up/sms/send', undefined, options)
  }

  /**
   * Verify the step-up SMS code. The new session counts as a fresh second factor, and is stored
   * the way `login()` stores its session.
   */
  async verifyStepUpSms(code: string, options?: RequestOptions): Promise<AuthTokens> {
    const result = await this.client.post<AuthTokens>('/auth/step-up/sms/verify', { code }, options)
    await this.client.setSession(result)
    return result
  }

  /**
   * Refresh the access token using a refresh token.
   */
  async refresh(input: { refresh_token: string }, options?: RequestOptions): Promise<AuthTokens> {
    const result = await this.client.post<AuthTokens>('/auth/refresh', input, options)
    await this.client.setSession(result)
    return result
  }

  /**
   * Log out: revoke the current server session and clear the stored tokens.
   *
   * Reads the refresh token the SDK holds and revokes exactly that session server-side, then
   * always clears local tokens — even if the network call fails or there was no token — so the
   * device is signed out regardless. Idempotent: a second call is a no-op that still resolves.
   *
   * @returns `{ ok, revoked }` where `revoked` is true only when the server confirmed revocation.
   *   `revoked: false` means local credentials were cleared but the server session may persist
   *   until expiry (offline, or already revoked) — callers should not claim remote sign-out then.
   */
  async logout(options?: RequestOptions): Promise<{ ok: boolean; revoked: boolean }> {
    const refreshToken = await this.client.getStoredRefreshToken()
    let revoked = false
    try {
      if (refreshToken) {
        await this.client.post<{ ok: boolean }>('/auth/logout', { refresh_token: refreshToken }, options)
        revoked = true
      }
    } finally {
      await this.client.clearToken()
    }
    return { ok: true, revoked }
  }

  /**
   * Request a password reset email.
   */
  async forgotPassword(input: ForgotPasswordInput, options?: RequestOptions): Promise<MessageResponse> {
    return this.client.post<MessageResponse>('/auth/forgot-password', input, options)
  }

  /**
   * Reset the password using a token from the reset email.
   */
  async resetPassword(input: ResetPasswordInput, options?: RequestOptions): Promise<MessageResponse> {
    return this.client.post<MessageResponse>('/auth/reset-password', input, options)
  }

  /**
   * Set the signed-in account's market (a code from `markets.list`). Allowed only while no verified phone has decided it:
   * after that it rejects with `409 market_locked` (`isMarketLocked`), and a code not in the registry with
   * `422 market_unresolved`. Returns the updated profile.
   */
  async setMarket(market: string, options?: RequestOptions): Promise<UserProfile> {
    return this.client.patch<UserProfile>('/auth/me/market', { market }, options)
  }

  /**
   * Get the current authenticated user's profile.
   */
  async me(options?: RequestOptions): Promise<UserProfile> {
    return this.client.get<UserProfile>('/auth/me', undefined, options)
  }

  /**
   * Complete the onboarding flow.
   */
  async completeOnboarding(input: CompleteOnboardingInput, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>('/auth/onboarding/complete', input, options)
  }

  /**
   * Verify 2FA code during login. Tokens are auto-persisted.
   */
  async verify2FA(input: Verify2FAInput, options?: RequestOptions): Promise<AuthTokens> {
    const result = await this.client.post<AuthTokens>('/auth/2fa/login', input, this.client.withAppId(options))
    await this.client.setSession(result)
    return result
  }

  /**
   * Send a 2FA challenge during login (for SMS/email methods).
   * Call before verify2FA when the user picks a non-TOTP method.
   */
  async sendLogin2FAChallenge(input: { temp_token: string; method_id: string }, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>('/auth/2fa/login/challenge', input, options)
  }

  /**
   * Send a verification code to the user's email.
   */
  async sendVerificationCode(email?: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>('/auth/verify-email/send', email ? { email } : undefined, options)
  }

  /**
   * Verify the email with the 6-digit code.
   */
  async verifyEmail(code: string, email?: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>('/auth/verify-email/confirm', email ? { code, email } : { code }, options)
  }

  /**
   * Upgrade the current user to a seller role.
   */
  async becomeSeller(input: BecomeSellerInput, options?: RequestOptions): Promise<{ ok: true; roles: string[]; sti_score: number }> {
    return this.client.post<{ ok: true; roles: string[]; sti_score: number }>('/auth/become-seller', input, options)
  }

  /**
   * Upgrade the current user to a bale (wholesale) seller role.
   * Mutually exclusive with retail seller — 409 if already a retail seller.
   */
  async becomeBaleSeller(input: BecomeBaleSellerInput, options?: RequestOptions): Promise<{ ok: true; roles: string[] }> {
    return this.client.post<{ ok: true; roles: string[] }>('/auth/become-bale-seller', input, options)
  }

  /**
   * Check if the account is eligible for deletion and what blockers exist.
   */
  async getDeletionEligibility(options?: RequestOptions): Promise<{ eligible: boolean; reasons: string[]; totp_enabled: boolean }> {
    return this.client.get<{ eligible: boolean; reasons: string[]; totp_enabled: boolean }>('/auth/account/deletion-eligibility', undefined, options)
  }

  /**
   * Request account deletion. Sends a confirmation email if eligible. The reason and note are optional and kept on the audit trail only.
   *
   * @throws {APIError} `400 invalid_input` for a reason it does not know or a note over 500 characters.
   */
  async requestAccountDeletion(options?: RequestOptions): Promise<{ ok: true } | { blocked: true; reasons: string[] }>
  async requestAccountDeletion(input: RequestAccountDeletionInput, options?: RequestOptions): Promise<{ ok: true } | { blocked: true; reasons: string[] }>
  async requestAccountDeletion(inputOrOptions?: RequestAccountDeletionInput | RequestOptions, maybeOptions?: RequestOptions): Promise<{ ok: true } | { blocked: true; reasons: string[] }> {
    const withInput = maybeOptions !== undefined || (inputOrOptions !== undefined && ('reason' in inputOrOptions || 'note' in inputOrOptions))
    const input = withInput ? (inputOrOptions as RequestAccountDeletionInput) : undefined
    const options = withInput ? maybeOptions : (inputOrOptions as RequestOptions | undefined)
    return this.client.post<{ ok: true } | { blocked: true; reasons: string[] }>('/auth/account/deletion-request', input, options)
  }

  /**
   * Confirm account deletion (from emailed link). Clears local session on success.
   */
  async confirmAccountDeletion(input: { token: string; code?: string }, options?: RequestOptions): Promise<{ ok: true }> {
    const result = await this.client.delete<{ ok: true }>('/auth/account', input, options)
    await this.client.clearToken()
    return result
  }

  // ── Invites (attribution only, no reward) ──

  /** The account's invite code and link, made the first time it asks and the same after. */
  async getInviteLink(options?: RequestOptions): Promise<InviteLink> {
    return this.client.get<InviteLink>('/auth/invites/link', undefined, options)
  }

  /**
   * The people who joined through the account's link, newest first, with how many joined and how many placed a first order.
   * Page with `next_cursor`.
   *
   * @throws {APIError} `400 invalid_input`, `400 invalid_cursor`.
   */
  async listInvites(params?: ListInvitesParams, options?: RequestOptions): Promise<InviteList> {
    const query: Record<string, string | number> = {}
    if (params?.cursor !== undefined) query.cursor = params.cursor
    if (params?.limit !== undefined) query.limit = params.limit
    return this.client.get<InviteList>('/auth/invites', Object.keys(query).length > 0 ? query : undefined, options)
  }

  /**
   * A new account says which invite link it came through. Once, within 14 days of joining, never its own code; claiming again
   * changes nothing (`already: true`).
   *
   * @throws {APIError} `404 invite_not_found`, `409 invite_own_code`, `409 invite_window_closed`.
   */
  async claimInvite(code: string, options?: RequestOptions): Promise<InviteClaim> {
    return this.client.post<InviteClaim>('/auth/invites/claim', { code }, options)
  }

  // ── Passkey Login ──

  /**
   * Start passkey login — get assertion options for navigator.credentials.get().
   */
  async startPasskeyLogin(input: { temp_token: string; method_id?: string }, options?: RequestOptions): Promise<{ options: PublicKeyCredentialRequestOptionsJSON }> {
    return this.client.post<{ options: PublicKeyCredentialRequestOptionsJSON }>('/auth/2fa/login/passkey/start', input, options)
  }

  /**
   * Finish passkey login — submit the browser's assertion response. Tokens are auto-persisted.
   */
  async finishPasskeyLogin(input: { temp_token: string; credential: AuthenticationResponseJSON }, options?: RequestOptions): Promise<AuthTokens> {
    const result = await this.client.post<AuthTokens>('/auth/2fa/login/passkey/finish', input, options)
    await this.client.setSession(result)
    return result
  }

  /**
   * One-time root bootstrap. The setup secret travels in a header and is never part of the JSON
   * body, where an error logger or request capture is more likely to record it.
   */
  async setupRoot(input: RootSetupInput, options?: RequestOptions): Promise<RootSetupResult> {
    const { setup_secret, ...body } = input
    return this.client.post<RootSetupResult>(
      '/auth/root/setup',
      body,
      { ...options, headers: { ...options?.headers, 'X-Root-Setup-Secret': setup_secret } },
    )
  }

  // ── Capabilities and backup-code lifecycle ──

  /** Public auth-mode document. Never requires or changes the session. */
  async capabilities(options?: RequestOptions): Promise<AuthCapabilities> {
    return this.client.get<AuthCapabilities>('/auth/capabilities', undefined, options)
  }

  /**
   * Start changing the primary email. Needs the `account.email.change` step-up grant (critical, bound to this request). A 6 digit
   * code is sent to `new_email`; nothing changes until {@link AuthModule.confirmEmailChange}.
   *
   * @throws {APIError} `email_in_use` (409), `same_email` (400), `invalid_input` (400), `too_many_attempts` (429)
   */
  async changeEmail(input: ChangeEmailInput, options?: RequestOptions): Promise<ChangeEmailResult> {
    return this.client.post<ChangeEmailResult>('/auth/email/change', input, options)
  }

  /**
   * Confirm an email change with the code sent to the new address. The email changes at once and the old address can undo it
   * for 7 days.
   *
   * @throws {APIError} `invalid_code` (400), `too_many_attempts` (429, the request is dead), `email_in_use` (409)
   */
  async confirmEmailChange(input: { code: string }, options?: RequestOptions): Promise<ConfirmEmailChangeResult> {
    return this.client.post<ConfirmEmailChangeResult>('/auth/email/change/confirm', input, options)
  }

  /** What an email change looks like now: a request waiting for its code, and an undo window still open. */
  async getEmailChange(options?: RequestOptions): Promise<EmailChangeStatus> {
    return this.client.get<EmailChangeStatus>('/auth/email/change', undefined, options)
  }

  /** Drop the email change that is waiting for its code. */
  async cancelEmailChange(options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>('/auth/email/change', undefined, options)
  }

  /**
   * Take an email change back with the secret from the link sent to the old address. Public (no session). Restores the old
   * address and signs the account out everywhere.
   *
   * @throws {APIError} `invalid_token` (400) when the link is wrong, used or older than 7 days
   */
  async undoEmailChange(input: { token: string }, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>('/auth/email/change/undo', input, options)
  }

  /** The account's own recent security events, newest first. Read only; no address, code, credential or IP. */
  async securityActivity(params?: SecurityActivityParams, options?: RequestOptions): Promise<SecurityActivityPage> {
    const query: Record<string, string | number> = {}
    if (params?.days !== undefined) query.days = params.days
    if (params?.limit !== undefined) query.limit = params.limit
    if (params?.cursor !== undefined) query.cursor = params.cursor
    return this.client.get<SecurityActivityPage>('/auth/security-activity', Object.keys(query).length > 0 ? query : undefined, options)
  }

  /**
   * Replace every backup code after re-proving the current password.
   *
   * The result is intentionally not persisted by the SDK: codes are shown once, and storing them in
   * a browser turns a recovery credential into something a stolen session can read.
   */
  async regenerateBackupCodes(
    currentPassword: string,
    options?: RequestOptions,
  ): Promise<RegenerateBackupCodesResult> {
    return this.client.post<RegenerateBackupCodesResult>(
      '/auth/2fa/backup-codes/regenerate',
      { current_password: currentPassword },
      options,
    )
  }

  // ── Assisted account recovery ──

  async requestRecovery(
    input: RequestRecoveryInput,
    options?: RequestOptions,
  ): Promise<RequestRecoveryResult> {
    return this.client.post<RequestRecoveryResult>('/auth/recovery/request', input, options)
  }

  /**
   * Cancel with the token from the email. Always returns ok, whether it was valid or already used,
   * so this cannot be used to probe for live recoveries.
   */
  async cancelRecovery(token: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>('/auth/recovery/cancel', { token }, options)
  }

  async recoveryStatus(tempToken: string, options?: RequestOptions): Promise<RecoveryStatusResult> {
    return this.client.get<RecoveryStatusResult>('/auth/recovery/status', { temp_token: tempToken }, options)
  }

  /**
   * Complete with a fresh temp token once cooling-off ends. Tokens are persisted; backup codes are
   * returned to the caller only and never stored.
   */
  async completeRecovery(tempToken: string, options?: RequestOptions): Promise<CompleteRecoveryResult> {
    const result = await this.client.post<CompleteRecoveryResult>('/auth/recovery/complete', { temp_token: tempToken }, options)
    await this.client.setSession(result)
    return result
  }

  // ── Account recovery review (requires recovery:review) ──

  async listRecoveryRequests(
    status: AdminRecoveryRequest['status'] = 'pending',
    options?: RequestOptions,
  ): Promise<{ requests: AdminRecoveryRequest[] }> {
    return this.client.get<{ requests: AdminRecoveryRequest[] }>('/auth/recovery/queue', { status }, options)
  }

  async approveRecovery(
    id: string,
    reviewNote: string,
    options?: RequestOptions,
  ): Promise<{ id: string; status: 'approved'; effective_at: string }> {
    return this.client.post<{ id: string; status: 'approved'; effective_at: string }>(
      `/auth/recovery/${id}/approve`,
      { review_note: reviewNote },
      options,
    )
  }

  async rejectRecovery(
    id: string,
    reviewNote: string,
    options?: RequestOptions,
  ): Promise<{ id: string; status: 'rejected' }> {
    return this.client.post<{ id: string; status: 'rejected' }>(
      `/auth/recovery/${id}/reject`,
      { review_note: reviewNote },
      options,
    )
  }

  async recoveryEvents(id: string, options?: RequestOptions): Promise<{ events: AdminRecoveryEvent[] }> {
    return this.client.get<{ events: AdminRecoveryEvent[] }>(`/auth/recovery/${id}/events`, undefined, options)
  }
}
