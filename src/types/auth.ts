import type { MarketRefusal } from './markets'

export interface AuthTokens {
  access_token: string
  refresh_token: string
  expires_in: number
}

export interface MessageResponse {
  message: string
}

export interface EmailRegisterInput {
  email: string
  password: string // min 8 chars
  display_name?: string
  device?: string
  /**
   * The market code the sign-up page resolved (UPPERCASE ISO 3166-1 alpha-2, one of the codes `GET /markets`
   * returns): the market the visitor chose, else the visitor's country. The server needs it and never picks
   * one. Send it when the page resolved one; with none, the account is created without a market and the app asks for
   * it at launch (`auth.setMarket`). An unknown code is refused with `422 market_unresolved` and no account is created.
   * When the account later verifies a phone number, the number's market replaces this one.
   */
  market?: string
}

export interface PhoneRegisterInput {
  phone: string // format: +254XXXXXXXXX
}

/** A phone register or OTP send is refused with this body when the number's calling code belongs to no market. */
export type PhoneRegisterMarketRefusal = MarketRefusal

/** An email register is refused with this body when `market` is not a market in the registry. */
export type EmailRegisterMarketRefusal = MarketRefusal

/** `PATCH /auth/me/market` is refused with `market_locked` (409) after a verified phone decided the market, `market_unresolved` (422) for a code not in the registry. */
export interface SetMarketRefusal {
  error: 'market_locked' | 'market_unresolved'
  message?: string
}

export type RegisterInput = EmailRegisterInput | PhoneRegisterInput

export interface EmailLoginInput {
  email: string
  password: string
  device?: string
  remember?: boolean
}

export interface PhoneLoginInput {
  phone: string
}

export type LoginInput = EmailLoginInput | PhoneLoginInput

export interface SendOtpInput {
  phone: string
}

export interface VerifyOtpInput {
  phone: string
  code: string // 6 digits
}

export interface ForgotPasswordInput {
  email: string
}

export interface ResetPasswordInput {
  token: string
  password: string
}

export interface CompleteOnboardingInput {
  display_name: string
  county: string
  phone: string
}

export interface TwoFactorRequired {
  requires_2fa: true
  temp_token: string
  methods?: { id: string; type: TwoFactorMethodType; label: string | null }[]
}

export interface Verify2FAInput {
  temp_token: string
  code: string
  method_id?: string
}

export const TWO_FACTOR_METHOD_TYPES = ['totp', 'sms', 'email', 'passkey', 'app'] as const
export type TwoFactorMethodType = typeof TWO_FACTOR_METHOD_TYPES[number]

export interface TwoFactorMethod {
  id: string
  type: TwoFactorMethodType
  label: string | null
  enabled: boolean
  is_primary: boolean
  verified_at: string | null
  created_at: string
  last_used_at: string | null
}

export interface Add2FAMethodInput {
  type: TwoFactorMethodType
  label?: string
  target?: string
}

export interface Add2FAMethodResult {
  id: string
  otpauth_uri?: string
  secret?: string
}

/** WebAuthn L2 JSON — options returned by the server for navigator.credentials.create() */
export interface PublicKeyCredentialCreationOptionsJSON {
  rp: { name: string; id?: string }
  user: { id: string; name: string; displayName: string }
  challenge: string
  pubKeyCredParams: { type: string; alg: number }[]
  timeout?: number
  excludeCredentials?: { id: string; type: string; transports?: string[] }[]
  authenticatorSelection?: { authenticatorAttachment?: string; residentKey?: string; requireResidentKey?: boolean; userVerification?: string }
  attestation?: string
  extensions?: Record<string, unknown>
}

/** WebAuthn L2 JSON — the browser's response from navigator.credentials.create() */
export interface RegistrationResponseJSON {
  id: string
  rawId: string
  response: { clientDataJSON: string; attestationObject: string; transports?: string[] }
  type: string
  clientExtensionResults?: Record<string, unknown>
  authenticatorAttachment?: string
}

/** WebAuthn L2 JSON — options returned by the server for navigator.credentials.get() */
export interface PublicKeyCredentialRequestOptionsJSON {
  challenge: string
  timeout?: number
  rpId?: string
  allowCredentials?: { id: string; type: string; transports?: string[] }[]
  userVerification?: string
  extensions?: Record<string, unknown>
}

/** WebAuthn L2 JSON — the browser's response from navigator.credentials.get() */
export interface AuthenticationResponseJSON {
  id: string
  rawId: string
  response: { clientDataJSON: string; authenticatorData: string; signature: string; userHandle?: string }
  type: string
  clientExtensionResults?: Record<string, unknown>
  authenticatorAttachment?: string
}

export type BusinessType = 'individual' | 'business'
export type SellerType = 'retail' | 'bale'

export interface BecomeSellerInput {
  business_type?: BusinessType
  /** @deprecated Use business_type instead */
  seller_type?: 'individual' | 'business'
  sti_score?: number
  business_name?: string
  id_number?: string
  kra_pin?: string
  /** Contact / payout phone in any common local form; stored on the business in E.164. Invalid is a 400. */
  phone?: string
  /** A region name from `sdk.markets.regions()`; stored canonically. Invalid is a 400. */
  county?: string
  town?: string
  categories?: string[]
  condition_grades?: string[]
  delivery_method?: 'self' | 'mitumba-logistics'
  price_range_min?: number
  price_range_max?: number
}

export interface BecomeBaleSellerInput {
  business_type?: BusinessType
  business_name?: string
  kra_pin?: string
  id_number?: string
  /** Contact / payout phone in any common local form; stored on the business in E.164. Invalid is a 400. */
  phone?: string
  /** A region name from `sdk.markets.regions()`; stored canonically. Invalid is a 400. */
  county?: string
}

export interface UserProfile {
  id: string
  email: string | null
  phone: string | null
  display_name: string | null
  city_id: string | null
  county: string | null
  bio: string | null
  avatar_url: string | null
  onboarding_completed: boolean
  email_verified: boolean
  /** When the phone number was verified by a code, or null while it is not verified. */
  phone_verified_at: string | null
  /**
   * The market of the account (a code from `markets.list`): the market of its verified phone number, else the one chosen at
   * sign-up or at launch. Null when the account has none yet: show the market chooser and call `auth.setMarket`.
   */
  market_code: string | null
  /** True once a verified phone number has decided the market: `auth.setMarket` is then refused with `409 market_locked`. Absent from a server that predates it. */
  market_locked?: boolean
  /** When the email address was verified, or null while it is not verified. */
  email_verified_at: string | null
  totp_enabled: boolean
  totp_configured: boolean
  /**
   * Whether the account has a password. False for an account made with a passkey or a phone number only: offer "Add a password"
   * (the reset link, `auth.forgotPassword`) instead of "Change password". Absent from a server that predates it. Never the hash.
   */
  has_password?: boolean
  two_factor_methods_count?: number
  sms_2fa_available?: boolean
  email_2fa_available?: boolean
  /** Unused backup codes left. */
  backup_codes_remaining?: number
  /** True at two or fewer, while a verified second factor exists. */
  backup_codes_low?: boolean
  /** Explicit admin grants, whether or not they currently reach the token. */
  admin_permissions?: import('./admin').AdminPermission[]
  /** Grants exist but are withheld until a second factor is verified. */
  admin_enrolment_required?: boolean
  is_active: boolean
  created_at: string
  roles: string[]
}


// ── Public capabilities, backup-code lifecycle, and assisted recovery ─────────

/** Answer to sending a verification code by SMS. */
export interface PhoneCodeSent {
  /** The number with its middle digits hidden, e.g. `0712 ••• 678`. */
  masked: string
  /** Seconds to wait before another code can be requested. */
  resend_after: number
}

/** Answer to confirming a phone code. */
export interface PhoneCodeConfirmed {
  /** The verified number in international format, e.g. `+254712345678`. */
  phone: string
  phone_verified_at: string
}

export interface AuthCapabilities {
  sms_otp_enabled: boolean
  /** True when sign-up with a phone number is offered alongside email sign-up. */
  phone_signup_enabled?: boolean
  email_2fa_enabled: boolean
  password_min_length: number
  /**
   * Passkeys may be used to sign in on their own (no password, no username). Optional so a client built
   * against an older server reads `undefined`; only `true` turns the feature on. The device must also
   * support passkeys: check that on the client before drawing the button.
   */
  passkey_first_factor?: boolean
}

/** A passkey registered for sign-in. Key material is never returned. */
export interface Passkey {
  id: string
  /** The label the user gave it. */
  name: string
  created_at: string
  last_used_at: string | null
  transports: string[]
  device_type: 'single_device' | 'multi_device' | null
  /** True when the passkey is synced between the user's devices. */
  backed_up: boolean
}

/** Start of registering a passkey. Needs a second factor used in the last 10 minutes (403 `step_up_required`). */
export interface PasskeyRegistrationOptions {
  /** Hand back to `register()` with the credential. Valid for `expires_in` seconds, once. */
  registration_id: string
  options: PublicKeyCredentialCreationOptionsJSON
  expires_in: number
}

/** Start of a passkey sign-in. No account is named: the device offers the passkeys it holds. */
export interface PasskeyAuthenticationOptions {
  /** Hand back to `authenticate()` with the credential. Valid for `expires_in` seconds, once. */
  attempt_id: string
  options: PublicKeyCredentialRequestOptionsJSON
  expires_in: number
}

/** The other things a device may be asked to do with biometric unlock. */
export type BiometricUnlockApp = 'seller' | 'buyer'

export interface EnableBiometricUnlockInput {
  /** A stable id of this installation, 8 to 128 characters of letters, digits and `._:-`. */
  device_id: string
  app: BiometricUnlockApp
  device_name?: string
}

/** A device on the account with biometric unlock switched on. */
export interface AccountDevice {
  device_id: string
  app: BiometricUnlockApp
  device_name: string | null
  biometric_unlock: {
    enabled: true
    enabled_at: string
    /** The second factor the session had used when unlock was enabled (`totp`, `sms`, `passkey`, ...). */
    step_up_strength: string
    step_up_at: string
  }
}

export interface RegenerateBackupCodesResult {
  /** Shown once. Never persisted by the SDK. */
  backup_codes: string[]
  remaining: number
}

export type RecoveryStatus = 'none' | 'pending' | 'approved'

export interface RequestRecoveryInput {
  temp_token: string
  reason?: string
}

export interface RequestRecoveryResult {
  id: string
  status: 'pending' | 'approved'
  cooling_off_hours: number
  payout_freeze_days?: number
  hours_remaining?: number | null
  already_open: boolean
}

export interface RecoveryStatusResult {
  status: RecoveryStatus
  id?: string
  cooling_off_hours: number
  payout_freeze_days?: number
  hours_remaining?: number | null
  can_complete?: boolean
}

export interface CompleteRecoveryResult extends AuthTokens {
  /** Shown once. Never persisted by the SDK. */
  backup_codes: string[]
  payout_frozen_until: string
  payout_freeze_days: number
}

export interface AdminRecoveryRequest {
  id: string
  user_id: string
  email: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed'
  reason: string | null
  requested_ip: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  review_note: string | null
  effective_at: string | null
  completed_at: string | null
  created_at: string
}

export interface AdminRecoveryEvent {
  id: string
  event: string
  actor_id: string | null
  detail: string | null
  created_at: string
}

export interface RootSetupInput {
  email: string
  password: string
  /** One-time bootstrap secret, removed from the Worker immediately after setup. */
  setup_secret: string
}

export interface RootSetupResult {
  ok: true
  permissions: import('./admin').AdminPermission[]
  next_step: string
}


// ── OAuth session hand-off (relying-party authorization code + PKCE) ──────────

/**
 * Request body for the authorize (mint) step. The accounts app calls this once the user is
 * authenticated to mint a one-time authorization code for the relying party.
 *
 * The SDK always sets `code_challenge_method: 'S256'` internally, so callers never supply it.
 */
export interface OAuthAuthorizeInput {
  /** The relying party's registered client identifier. */
  client_id: string
  /** The registered redirect URI the one-time code is returned to. */
  redirect_uri: string
  /** Optional space-delimited list of requested scopes. */
  scope?: string
  /** Opaque value echoed back unchanged, used by the relying party for CSRF protection. */
  state: string
  /** The PKCE code challenge (base64url SHA-256 of the verifier). */
  code_challenge: string
  /**
   * The OpenID Connect `nonce` from the relying party's authentication request. Carried to the
   * one-time code and echoed in the id_token's `nonce` claim, so the relying party can bind the
   * id_token to its own request and reject a replayed one. Pass it whenever the relying party sent it.
   */
  nonce?: string
}

/**
 * Result of the authorize (mint) step: a one-time authorization code plus the echoed state.
 */
export interface OAuthAuthorizeResult {
  /** One-time authorization code to redirect back to the relying party. */
  code: string
  /** The `state` value supplied in the request, echoed back unchanged. */
  state: string
}

/**
 * Request body for the token exchange step. The relying party exchanges the one-time code for a
 * token pair. `grant_type` is set to `'authorization_code'` by the SDK, so callers need not pass it.
 */
export interface OAuthTokenExchangeInput {
  /** Always `'authorization_code'`. Defaulted by the SDK; callers may omit it. */
  grant_type?: 'authorization_code'
  /** The one-time authorization code returned by the authorize step. */
  code: string
  /** The redirect URI used in the authorize step; must match exactly. */
  redirect_uri: string
  /** The relying party's registered client identifier. */
  client_id: string
  /** The PKCE code verifier that matches the earlier code challenge. */
  code_verifier: string
  /** The client secret for confidential clients. Omit for public clients. */
  client_secret?: string
}

/**
 * Result of a successful token exchange.
 *
 * What a client receives depends on its registration:
 *
 * - **The Mitumba marketplace** receives a Mitumba session: `access_token` plus `refresh_token`.
 * - **Every other relying party** receives an access token addressed only to itself (its `aud` is the
 *   client's `client_id`), limited to the consented `scope`, plus an `id_token`. There is **no**
 *   `refresh_token`: renew by repeating the authorization flow (silently with `prompt=none` where the
 *   client is permitted). Verify both tokens against the published JWKS (`getJwks()`). The access
 *   token is not accepted by Mitumba's APIs, only by `userinfo()` and the relying party's own API.
 */
export interface OAuthTokenResult {
  /** The access token (JWT) for authenticated requests. */
  access_token: string
  /** The refresh token used to rotate the access token. Present only for a Mitumba session. */
  refresh_token?: string
  /** The OpenID Connect ID token (ES256). Always present for a relying party. */
  id_token?: string
  /** Lifetime of the access token in seconds. */
  expires_in: number
  /** Always `'Bearer'`. */
  token_type: 'Bearer'
  /** Space-delimited list of scopes actually granted. */
  scope: string
}

/**
 * The OpenID Connect discovery document, as served by `GET /auth/oauth/openid-configuration`.
 *
 * A relying party reads this once to learn the provider's endpoints and capabilities instead of
 * hard-coding them. The fields mirror the standard OIDC discovery metadata the backend advertises.
 */
export interface OpenIdConfiguration {
  /** The issuer identifier that appears in id_token `iss`. */
  issuer: string
  /** Where the authorization code is minted. */
  authorization_endpoint: string
  /** Where a code is exchanged for tokens. */
  token_endpoint: string
  /** Where the consented claims for an access token are read. */
  userinfo_endpoint: string
  /** The JWKS URL whose public keys verify id_token signatures. */
  jwks_uri: string
  /** Supported OAuth response types (e.g. `['code']`). */
  response_types_supported: string[]
  /** Supported grant types (e.g. `['authorization_code']`). */
  grant_types_supported: string[]
  /** Supported PKCE challenge methods (e.g. `['S256']`). */
  code_challenge_methods_supported: string[]
  /** id_token signing algorithms (e.g. `['ES256']`). */
  id_token_signing_alg_values_supported: string[]
  /**
   * Requestable scopes: the identity scopes and the resource scopes
   * (e.g. `['openid','profile','email','phone','account:read','listings:read','listings:write','orders:read','shop:manage']`).
   */
  scopes_supported: string[]
  /** Subject identifier types (e.g. `['public']`). */
  subject_types_supported: string[]
  /** Supported client authentication methods at the token endpoint. */
  token_endpoint_auth_methods_supported: string[]
}

/** A single JSON Web Key, public parameters only (as served by the JWKS endpoint). */
export interface Jwk {
  /** Key type, e.g. `'EC'`. */
  kty: string
  /** Intended use, e.g. `'sig'`. */
  use?: string
  /** Algorithm, e.g. `'ES256'`. */
  alg?: string
  /** Key id; matches the id_token header `kid`. */
  kid?: string
  /** Curve for EC keys, e.g. `'P-256'`. */
  crv?: string
  /** EC public x coordinate (base64url). */
  x?: string
  /** EC public y coordinate (base64url). */
  y?: string
}

/** The JWKS document: the set of public keys that verify provider-issued id_tokens. */
export interface Jwks {
  keys: Jwk[]
}

/**
 * The OIDC userinfo claim set, from `GET /auth/oauth/userinfo`.
 *
 * `sub` is always present; the identity claims appear per the access token's granted scopes. Extra
 * claims the provider adds later are tolerated via the index signature rather than dropped.
 */
export interface UserInfo {
  /** The stable subject identifier (the user id). Always present. */
  sub: string
  /** Primary email, when the `email` scope was granted. */
  email?: string
  /** Whether the email is verified, when present. */
  email_verified?: boolean
  /** Display name, when the `profile` scope was granted. */
  name?: string
  /** Avatar URL, when the `profile` scope was granted. */
  picture?: string
  /** Phone number, when the `phone` scope was granted. */
  phone_number?: string
  /** Additional provider claims are preserved rather than discarded. */
  [claim: string]: unknown
}

/**
 * Input for recording a user's consent to a client's scopes (`POST /auth/oauth/consent`).
 *
 * Posted by the accounts consent screen before it retries the authorize call. `scope` is the OIDC
 * space-delimited scope string the user is granting this client.
 */
export interface OAuthConsentInput {
  /** The relying party's registered client identifier. */
  client_id: string
  /** Space-delimited scopes the user is granting this client. */
  scope: string
}

/**
 * A plain-language description of one resource scope, for a consent screen or a connected-products
 * view. Resource scopes only: identity scopes (`openid`, `profile`, `email`, `phone`) are not described.
 */
export interface OAuthScopeDescription {
  /** The scope, e.g. `listings:write`. */
  scope: string
  /** `write` when the scope lets the product change data, `read` when it only reads. */
  access: 'read' | 'write'
  /** What the scope allows, in English. */
  en: string
  /** What the scope allows, in Kiswahili. */
  sw: string
}

/** A single live consent, as listed for an account-management view (`GET /auth/oauth/consents`). */
export interface OAuthConsent {
  /** The client the consent is for. */
  client_id: string
  /** The client's display name, for showing in a "connected apps" list. */
  client_name: string
  /** The scopes the user has granted this client. */
  scopes: string[]
  /** The resource scopes in `scopes`, described in English and Kiswahili with a read or write marker. */
  scope_descriptions: OAuthScopeDescription[]
  /** When the consent was granted (ISO 8601). */
  granted_at: string
}

/** Result of revoking a consent (`DELETE /auth/oauth/consent/:clientId`). */
export interface OAuthConsentRevokeResult {
  ok: true
  /** True when a live consent was actually revoked; false when there was nothing to revoke. */
  revoked: boolean
}

/**
 * The authorize response when a `first_party_consent` client needs consent before a code is minted.
 *
 * A discriminated shape returned (with HTTP 200) by {@link OAuthModule.authorize} instead of
 * {@link OAuthAuthorizeResult}: no code was minted, and the accounts app should render a consent
 * screen for `scopes`, POST the consent, then retry authorize. Mirrors the `{ requires_2fa: true }`
 * convention on login.
 */
export interface OAuthConsentRequired {
  /** Discriminant: consent is required before a code can be issued. */
  consent_required: true
  /** The client requesting consent. */
  client_id: string
  /** The client's display name, for the consent screen. */
  client_name: string
  /** The scopes the user is being asked to grant. */
  scopes: string[]
  /** The resource scopes in `scopes`, described in English and Kiswahili with a read or write marker. */
  scope_descriptions: OAuthScopeDescription[]
}

/**
 * The result of a silent (`prompt=none`) authorization attempt.
 *
 * Discriminated on `ok` so a client can branch without try/catch for the expected outcomes: a
 * success carries the one-time `code` (+ echoed `state`) to redirect back to the relying party; a
 * failure carries a `reason` the client uses to decide its fallback (typically: do nothing and stay
 * logged out, or start a visible interactive sign-in). Only genuinely unexpected errors (network,
 * 5xx) throw from {@link OAuthModule.silentAuthorize}; the reasons below are returned, not thrown.
 *
 * - `login_required` — no usable session for a silent mint, or this client is not authorized for
 *   silent authentication. The client should fall back to a visible sign-in (or stay logged out).
 * - `interaction_required` — consent is needed and cannot be collected silently; fall back to a
 *   visible flow where the user can consent.
 * - `unauthenticated` — the request reached the gateway with no session at all (HTTP 401). Treated
 *   as a distinct, still-non-throwing reason so "not signed in yet" is a normal silent outcome.
 */
export type SilentAuthorizeResult =
  | { ok: true; code: string; state: string }
  | { ok: false; reason: 'login_required' | 'interaction_required' | 'unauthenticated' }

// ── App approval (2FA method `app`) ──

/** A Mitumba app install that can approve sign-ins. */
export interface ApproverDevice {
  id: string
  name: string
  model: string | null
  platform: 'android' | 'ios' | null
  /** Listed first. When it goes, the oldest remaining device becomes primary. */
  is_primary: boolean
  created_at: string
  last_used_at: string | null
}

export interface ApproverDeviceList {
  data: ApproverDevice[]
  /** Whether approving sign-ins from the app is offered right now. */
  available: boolean
}

/**
 * Register this install. `public_key` is an ECDSA P-256 key in SubjectPublicKeyInfo form, base64.
 * `signature` is the install's signature (SHA-256, raw r||s or DER, base64) over
 * `approverMessages.register(userId, install_id)`.
 */
export interface RegisterApproverInput {
  install_id: string
  public_key: string
  name: string
  model?: string
  platform?: 'android' | 'ios'
  signature: string
}

/** A fresh second factor: a code or backup code, or the password on an account without one. */
export interface RemoveApproverInput {
  code?: string
  password?: string
}

export interface ApprovalStart {
  approval_id: string
  /** The two-digit number to show on the signing-in screen. */
  number: number
  expires_at: string
}

export type ApprovalWait =
  | { status: 'pending'; expires_at: string }
  | ({ status: 'approved' } & AuthTokens)
  | { status: 'refused'; reason: 'wrong_number' | 'denied' }
  | { status: 'expired' }

/** A sign-in waiting for this device's answer. */
export interface PendingApproval {
  id: string
  /** Three numbers, one of them the signing-in screen's, in ascending order. */
  numbers: [number, number, number]
  /** Signed over with the answer: see `approverMessages.answer`. */
  nonce: string
  device: string
  location: string
  expires_at: string
}

export interface AnswerApprovalInput {
  install_id: string
  /** The number tapped, or `deny`. */
  choice: number | 'deny'
  /** Over `approverMessages.answer(approvalId, String(choice), nonce)`. */
  signature: string
}

export type ApprovalAnswer = { status: 'approved' } | { status: 'refused'; reason: 'wrong_number' | 'denied' }

/**
 * Why a session ended, when the server says so: the device was signed out from another device. Comes with the
 * 401 `session_revoked` of a token refresh, and is passed to `onAuthExpired`.
 */
export interface SessionEnded {
  reason: 'session_revoked'
  /** The device the ended session was on, as the session list names it; null when none was recorded. */
  device: string | null
  /** When the session was ended (ISO 8601). */
  ended_at: string
  /** The device that ended it; null when it was a security alert or the device is unknown. */
  ended_by_device: string | null
}


/** Why an account is being deleted, when the person says. Kept on the audit trail only. */
export type DeletionReason = 'not_using' | 'privacy' | 'too_many_emails' | 'found_alternative' | 'bad_experience' | 'other'

export interface RequestAccountDeletionInput {
  reason?: DeletionReason
  /** Up to 500 characters. */
  note?: string
}

// ── Invites: a link per account, and who joined through it (attribution only, no reward) ──────────────────

/** An account's invite code and the link to share. The code is 8 symbols (A to Z without I, L and O; 2 to 9). */
export interface InviteLink {
  code: string
  url: string
}

/** `joined`, or `first_order` once the invitee has a paid order. */
export type InviteStatus = 'joined' | 'first_order'

export interface Invite {
  id: string
  /** The invitee's first name, or "Someone". */
  name: string
  status: InviteStatus
  /** ISO 8601. */
  joined_at: string
  first_order_at: string | null
}

export interface ListInvitesParams {
  /** From the previous page's `next_cursor`. */
  cursor?: string
  /** 1 to 50. Default 20. */
  limit?: number
}

export interface InviteList extends InviteLink {
  /** Over every invite, not the page. */
  counts: { joined: number; first_order: number }
  /** Newest first. */
  data: Invite[]
  /** `null` on the last page. */
  next_cursor: string | null
}

export interface InviteClaim {
  ok: true
  attributed: true
  /** `true` when the account was already attributed: the first claim stands. */
  already: boolean
}

// ── Change the primary email (`/auth/email/change`) ──

/** Input for starting an email change. The code is sent to `new_email`. */
export interface ChangeEmailInput {
  new_email: string
}

/** A change waiting for the code sent to the new address. */
export interface PendingEmailChange {
  new_email: string
  /** When the code stops working (ISO 8601). */
  expires_at: string
}

/** Result of starting an email change (`POST /auth/email/change`). */
export interface ChangeEmailResult {
  ok: true
  pending: PendingEmailChange
}

/** Result of confirming an email change (`POST /auth/email/change/confirm`). */
export interface ConfirmEmailChangeResult {
  ok: true
  /** The account's email address now. */
  email: string
  /** Until when the old address can take the change back (ISO 8601, 7 days). */
  undo_until: string
}

/** What an email change looks like right now (`GET /auth/email/change`). */
export interface EmailChangeStatus {
  pending: PendingEmailChange | null
  /** Set while the old address can still undo a confirmed change. */
  undo: { undo_until: string } | null
}

// ── Connected products (`GET /auth/products`) ──

/** What the account is in a product. */
export interface AccountProductRelation {
  kind: 'buyer' | 'shop_owner' | 'shop_team' | 'none'
  /** The shop's name for `shop_owner` and `shop_team`. */
  shop_name: string | null
}

/** A first-party product the account can use. */
export interface AccountProduct {
  client_id: string
  name: string
  /** The product's web origin, from its registered redirect URI, or null. */
  origin: string | null
  /** `first_party_implicit` products cannot be disconnected; `first_party_consent` ones can. */
  trust_level: 'first_party_implicit' | 'first_party_consent'
  relation: AccountProductRelation
  /** The newest session of this account minted for the product (ISO 8601), or null. */
  last_active_at: string | null
  /** When the account consented, for `first_party_consent` products (ISO 8601), or null. */
  connected_at: string | null
}

// ── Security activity (`GET /auth/security-activity`) ──

export type SecurityActivityType =
  | 'signin' | 'signin_passkey' | 'signin_failed'
  | 'passkey_added' | 'passkey_removed' | 'passkey_renamed'
  | 'step_up' | 'step_up_failed'
  | 'email_change_requested' | 'email_changed' | 'email_change_undone'
  | 'biometric_unlock_on' | 'biometric_unlock_off'
  | 'export_requested' | 'deletion_requested'

/** One recent security event of the account. Carries no address, code, credential or IP. */
export interface SecurityActivityEvent {
  id: string
  /** One of {@link SecurityActivityType}; treat an unknown value as a generic event. */
  type: SecurityActivityType | (string & {})
  at: string
  /** The coarse place (city, country) of a sign-in, or null. */
  place: string | null
  /** The product of a sign-in (client id or `native`), or null. */
  app: string | null
}

export interface SecurityActivityParams {
  /** How far back, 1 to 90 days. Default 30. */
  days?: number
  /** Page size, 1 to 100. Default 30. */
  limit?: number
  /** `next_cursor` of the previous page. */
  cursor?: string
}

export interface SecurityActivityPage {
  events: SecurityActivityEvent[]
  /** Pass as `cursor` for the next page; null on the last page. */
  next_cursor: string | null
}
