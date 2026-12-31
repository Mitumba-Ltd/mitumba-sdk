// Step-up: proving again, on the page, that the person is there now (docs/decisions/ADR-026 in the platform repo).

/** How a grant may be used. `session`: any request in the session until it expires. `fresh`: the same request, a few times, within 60 seconds. `critical`: the same request, once, within 60 seconds. */
export type StepUpTier = 'session' | 'fresh' | 'critical'

/** The ways to prove it, strongest first. */
export type StepUpMethod = 'passkey' | 'totp' | 'sms' | 'backup_code'

/**
 * The body of a `403 step_up_required`, as `requirement`. Every client builds the same sheet from it.
 * The client passes `action_id` and `request_hash` back to {@link StepUpModule.start} and never computes the hash.
 */
export interface StepUpRequirement {
  action_id: string
  tier: StepUpTier
  /** How long the grant lasts once earned, in seconds. */
  max_age_seconds: number
  /** True when the grant works for one request only. */
  single_use: boolean
  binding: 'session' | 'request'
  /** Null for a `session` grant. */
  request_hash: string | null
  /** The tier's methods, strongest first. {@link StepUpModule.methods} says which of them this account has. */
  methods: StepUpMethod[]
  /** What the sheet says it is for, in plain words ("Add a payout destination"). */
  summary: string
}

/** What the account can use for an action, strongest first. */
export interface StepUpMethods {
  action_id: string
  tier: StepUpTier
  methods: StepUpMethod[]
  sms: { available: boolean; masked: string | null; hold: string | null }
  /** True when the account has no usable method: send the person to Security to add one. */
  setup_needed: boolean
  /** Seconds until a lockout ends, 0 when not locked. */
  locked_for: number
}

export interface StepUpStartInput {
  action_id: string
  /** From the requirement. Required unless the tier is `session`. */
  request_hash?: string | null
  method: StepUpMethod
}

export interface StepUpStarted {
  challenge_id: string
  expires_at: string
  method: StepUpMethod
  /** WebAuthn `PublicKeyCredentialRequestOptionsJSON` for `passkey`. */
  options?: Record<string, unknown>
  /** For `sms`: the masked phone and seconds before a new code may be asked for. */
  sms?: { masked: string; resend_after: number }
}

export interface StepUpVerifyInput {
  challenge_id: string
  /** The WebAuthn assertion (`AuthenticationResponseJSON`) for `passkey`. */
  credential?: { id: string; [key: string]: unknown }
  /** The six-digit code for `totp` and `sms`, or a backup code. */
  code?: string
}

/** A grant. Keep `grant` in memory only: never in a URL, a cookie or storage. */
export interface StepUpGrant {
  grant: string
  expires_at: string
  action_id: string
  tier: StepUpTier
  method: StepUpMethod
  amr: string
  acr: string
}

/** The calls a handler makes, bound to the requirement being answered. */
export interface StepUpHelpers {
  signal?: AbortSignal
  methods(): Promise<StepUpMethods>
  start(method: StepUpMethod): Promise<StepUpStarted>
  verify(input: StepUpVerifyInput): Promise<StepUpGrant>
}

/**
 * The one place an app shows its sheet. Resolve with the grant, or with null when the person cancels.
 * The SDK calls it when a request is refused with `step_up_required`, then retries that request once with the grant.
 */
export type StepUpHandler = (requirement: StepUpRequirement, helpers: StepUpHelpers) => Promise<StepUpGrant | null>
