import { MitumbaClientConfig, APIErrorResponse, FileResponse, RequestOptions, SessionEnded, StaleListingEditBody, WebSocketLike } from './types'
import { RealtimeUnavailableError } from './types/messages-v2'
import type { StepUpGrant, StepUpHandler, StepUpHelpers, StepUpMethod, StepUpMethods, StepUpRequirement, StepUpStarted } from './types/step-up'
import { TokenStore, createTokenStore } from './token-store'

export class APIError extends Error {
  public readonly code: string
  public readonly status: number
  public readonly details?: unknown
  /** The decoded error body as the server sent it, for errors whose details are top-level fields. */
  public readonly body?: unknown

  constructor(status: number, data: APIErrorResponse, body?: unknown) {
    super(data.message || data.error)
    this.name = 'APIError'
    this.code = data.error
    this.status = status
    this.details = data.details
    this.body = body
  }
}

/** The header a step-up grant travels in. Never a URL, never a cookie. */
export const STEP_UP_GRANT_HEADER = 'X-Step-Up-Grant'

/** The header a sign-in carries to say which app it is. */
export const APP_ID_HEADER = 'X-Mitumba-App'
const APP_ID_PATTERN = /^[a-z0-9_-]{1,40}$/u

const STEP_UP_TIERS = ['session', 'fresh', 'critical']
const STEP_UP_METHODS = ['passkey', 'totp', 'sms', 'backup_code']

/** The requirement in a `403 step_up_required`, or null when the error is not one (or carries none, as an old server). */
export function stepUpRequirementOf(error: unknown): StepUpRequirement | null {
  if (!(error instanceof APIError) || error.code !== 'step_up_required') return null
  const requirement = (error.body as { requirement?: unknown } | undefined)?.requirement
  if (!requirement || typeof requirement !== 'object') return null
  const r = requirement as Record<string, unknown>
  if (typeof r.action_id !== 'string' || typeof r.tier !== 'string' || !STEP_UP_TIERS.includes(r.tier)) return null
  if (!Array.isArray(r.methods)) return null
  return {
    action_id: r.action_id,
    tier: r.tier as StepUpRequirement['tier'],
    max_age_seconds: typeof r.max_age_seconds === 'number' ? r.max_age_seconds : 60,
    single_use: r.single_use === true,
    binding: r.binding === 'session' ? 'session' : 'request',
    request_hash: typeof r.request_hash === 'string' ? r.request_hash : null,
    methods: r.methods.filter((m): m is StepUpMethod => typeof m === 'string' && STEP_UP_METHODS.includes(m)),
    summary: typeof r.summary === 'string' ? r.summary : 'Confirm it is you',
  }
}

/** The person closed the step-up sheet without confirming. */
export class StepUpCancelledError extends APIError {
  constructor() {
    super(403, { error: 'step_up_cancelled', message: 'Confirmation cancelled.' })
    this.name = 'StepUpCancelledError'
  }
}

const SESSION_ENDED_MESSAGE = 'You were signed out on another device. Please sign in again.'

/** The reason in a refresh refusal's body, or null when the body is not a `session_revoked` answer. */
function parseSessionEnded(value: unknown): (SessionEnded & { message: string }) | null {
  if (!value || typeof value !== 'object') return null
  const body = value as Record<string, unknown>
  if (body.error !== 'session_revoked' || typeof body.ended_at !== 'string') return null
  return {
    reason: 'session_revoked',
    device: typeof body.device === 'string' ? body.device : null,
    ended_at: body.ended_at,
    ended_by_device: typeof body.ended_by_device === 'string' ? body.ended_by_device : null,
    message: typeof body.message === 'string' && body.message ? body.message : SESSION_ENDED_MESSAGE,
  }
}

/**
 * Whether a caught error is "this device was signed out from another one", and narrows it to carry the
 * reason in `error.body`: `device`, `ended_at` and `ended_by_device`.
 */
export function isSessionEnded(error: unknown): error is APIError & { body: SessionEnded & { error: 'session_revoked'; message: string } } {
  return error instanceof APIError && error.status === 401 && error.code === 'session_revoked' && parseSessionEnded(error.body) !== null
}

/** Whether a caught error is `422 market_unresolved`: the server could not tell the account's (or the entity's) market. Show the market chooser, then retry. */
export function isMarketUnresolved(error: unknown): error is APIError {
  return error instanceof APIError && error.status === 422 && error.code === 'market_unresolved'
}

/** Whether a caught error is `409 market_locked`: a verified phone number has decided the account's market, so it cannot be set. */
export function isMarketLocked(error: unknown): error is APIError {
  return error instanceof APIError && error.status === 409 && error.code === 'market_locked'
}

/** Whether a caught error is `422 idempotency_key_reused`: the key was already used for a different request. Make a new key. */
export function isIdempotencyKeyReused(error: unknown): error is APIError {
  return error instanceof APIError && error.status === 422 && error.code === 'idempotency_key_reused'
}

/** Whether a caught error is `409 idempotency_in_progress`: the first send of this key is still running. Wait a second and send the same key again. */
export function isIdempotencyInProgress(error: unknown): error is APIError {
  return error instanceof APIError && error.status === 409 && error.code === 'idempotency_in_progress'
}

/**
 * Whether a caught error is `409 listing_changed`: a queued edit was made from an older copy. `error.body` carries
 * `server_copy`, the current listing, for the "two prices, choose one" screen.
 */
export function isStaleListingEdit(error: unknown): error is APIError & { body: StaleListingEditBody } {
  if (!(error instanceof APIError) || error.status !== 409 || error.code !== 'listing_changed') return false
  const body = error.body as { server_copy?: unknown } | undefined
  return typeof body?.server_copy === 'object' && body.server_copy !== null
}

function isExpiringSoon(token: string, thresholdSeconds: number): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    const exp = payload.exp as number
    return exp - (Date.now() / 1000) < thresholdSeconds
  } catch {
    return false
  }
}

/**
 * IAM and consumer refresh tokens are intentionally accepted by different endpoints. The access
 * token itself is the durable discriminator, including after IndexedDB hydration: IAM tokens carry
 * `ptype: 'iam'`; consumer and root tokens omit it.
 */
function refreshPathForToken(token: string | undefined): '/auth/refresh' | '/auth/iam/refresh' {
  if (!token) return '/auth/refresh'
  try {
    const encoded = token.split('.')[1]
    if (!encoded) return '/auth/refresh'
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(normalized)) as { ptype?: unknown }
    return payload.ptype === 'iam' ? '/auth/iam/refresh' : '/auth/refresh'
  } catch {
    return '/auth/refresh'
  }
}

/** Public session-establishment/lifecycle paths must never trigger a preflight refresh of another identity. */
function isSessionEndpoint(path: string): boolean {
  return path === '/auth/login'
    || path === '/auth/register'
    || path === '/auth/refresh'
    || path === '/auth/passkeys/authentication/options'
    || path === '/auth/passkeys/authentication/verify'
    || path === '/auth/iam/login'
    || path === '/auth/iam/login/2fa'
    || path === '/auth/iam/login/passkey/start'
    || path === '/auth/iam/login/passkey/finish'
    || path === '/auth/iam/activate'
    || path === '/auth/iam/refresh'
    || path === '/auth/iam/logout'
    // The Reply action of a push: the reply token is its credential, and a locked phone must not try a refresh first.
    || path === '/notify/push/reply'
}

function isErrorRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function normalizeAPIErrorResponse(value: unknown, fallbackMessage?: string): APIErrorResponse {
  if (isErrorRecord(value) && typeof value.error === 'string') {
    return {
      error: value.error,
      message: typeof value.message === 'string' ? value.message : fallbackMessage,
      details: value.details,
    }
  }
  if (isErrorRecord(value) && isErrorRecord(value.error) && typeof value.error.code === 'string') {
    return {
      error: value.error.code,
      message: typeof value.error.message === 'string' ? value.error.message : fallbackMessage,
      details: value.error.details,
    }
  }
  return { error: 'unknown_error', message: fallbackMessage }
}

class InvalidRefreshCredentialsError extends Error {
  constructor(readonly ended: (SessionEnded & { message: string }) | null = null) {
    super('Refresh credentials are invalid.')
    this.name = 'InvalidRefreshCredentialsError'
  }
}

function isTokenResponse(value: unknown): value is { access_token: string; refresh_token: string } {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.access_token === 'string'
    && candidate.access_token.length > 0
    && typeof candidate.refresh_token === 'string'
    && candidate.refresh_token.length > 0
}

export class APIClient {
  private config: MitumbaClientConfig
  private tokenStore: TokenStore
  private isRefreshing = false
  private refreshPromise: Promise<void> | null = null

  constructor(config: MitumbaClientConfig) {
    this.config = config
    this.tokenStore = config.tokenStore ?? createTokenStore()
    this.stepUpHandler = config.stepUp ?? null

    // Seed store from config if tokens provided
    if (config.token) {
      this.tokenStore.setTokens(config.token, config.refreshToken || '')
    }
  }

  public async setToken(token: string, refreshToken?: string): Promise<void> {
    this.config.token = token
    if (refreshToken && refreshToken.length > 0) {
      this.config.refreshToken = refreshToken
    }
    const effectiveRefresh = refreshToken && refreshToken.length > 0
      ? refreshToken
      : this.config.refreshToken && this.config.refreshToken.length > 0
        ? this.config.refreshToken
        : ''
    await this.tokenStore.setTokens(token, effectiveRefresh)
  }

  /**
   * Set both tokens explicitly. Requires a valid refresh token.
   * Preferred over setToken() to avoid dropping the refresh token.
   */
  public async setSession(tokens: { access_token: string; refresh_token: string }): Promise<void> {
    this.clearStepUpGrants()
    this.config.token = tokens.access_token
    this.config.refreshToken = tokens.refresh_token
    await this.tokenStore.setTokens(tokens.access_token, tokens.refresh_token)
  }

  public getToken(): string | undefined {
    return this.config.token
  }

  public getBaseUrl(): string {
    return this.config.baseUrl
  }

  /** Create an isomorphic WebSocket using the configured or global transport. */
  public createWebSocket(url: string, protocols: string | string[]): WebSocketLike {
    if (this.config.webSocketFactory) return this.config.webSocketFactory(url, protocols)
    const Constructor = globalThis.WebSocket
    if (typeof Constructor !== 'function') throw new RealtimeUnavailableError()
    return new Constructor(url, protocols) as unknown as WebSocketLike
  }

  public async clearToken(): Promise<void> {
    this.clearStepUpGrants()
    this.config.token = undefined
    this.config.refreshToken = undefined
    await this.tokenStore.clear()
  }

  /**
   * The current stored refresh token, or null if none. Exposed so logout can revoke the exact
   * token the SDK holds rather than relying on the caller to supply (or guess) it.
   */
  public async getStoredRefreshToken(): Promise<string | null> {
    return this.config.refreshToken ?? await this.tokenStore.getRefreshToken()
  }

  /**
   * Check if user has a stored session (access or refresh token available).
   */
  public async isAuthenticated(): Promise<boolean> {
    const access = this.config.token ?? await this.tokenStore.getAccessToken()
    if (access) return true
    const refresh = await this.tokenStore.getRefreshToken()
    return !!refresh
  }

  /**
   * Hydrate tokens from the store into memory (call on app boot).
   */
  public async hydrate(): Promise<void> {
    const access = await this.tokenStore.getAccessToken()
    const refresh = await this.tokenStore.getRefreshToken()
    if (access) this.config.token = access
    if (refresh) this.config.refreshToken = refresh
  }

  public async ensureFreshToken(options?: RequestOptions): Promise<void> {
    // Try hydrating from store if no in-memory token
    if (!this.config.token) {
      const stored = await this.tokenStore.getAccessToken()
      if (stored) this.config.token = stored
      const refresh = await this.tokenStore.getRefreshToken()
      if (refresh) this.config.refreshToken = refresh
    }

    // Proactive refresh if token expires within 60 seconds
    if (this.config.token && isExpiringSoon(this.config.token, 60) && this.config.refreshToken && this.config.refreshToken.length > 0) {
      await this.handleTokenRefresh(options?.signal)
    }
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    params?: Record<string, string | number | boolean | undefined>,
    options?: RequestOptions
  ): Promise<T> {
    const response = await this.send(method, path, body, params, options)
    if (response.status === 204) {
      return undefined as unknown as T
    }
    return response.json() as Promise<T>
  }

  /**
   * One request with authentication, proactive and reactive token refresh, retries and error decoding.
   * Resolves with the successful response, unread, so the caller chooses how to read its body.
   */
  private async send(
    method: string,
    path: string,
    body?: unknown,
    params?: Record<string, string | number | boolean | undefined>,
    options?: RequestOptions
  ): Promise<Response> {
    try {
      return await this.sendOnce(method, path, body, params, options)
    } catch (error) {
      const requirement = options?.stepUp === false || options?.stepUpGrant ? null : stepUpRequirementOf(error)
      if (!requirement || !this.stepUpHandler) throw error
      // A session grant earned a moment ago serves the next session-tier request without asking again.
      const kept = this.sessionStepUpGrant
      if (requirement.tier === 'session' && kept && Date.parse(kept.expires_at) > Date.now() + 2000) {
        try {
          return await this.sendOnce(method, path, body, params, { ...options, stepUpGrant: kept.grant })
        } catch (again) {
          // Revoked or expired on the server: forget it and ask. Any other failure is the answer.
          if (!stepUpRequirementOf(again)) throw again
          this.sessionStepUpGrant = null
        }
      }
      const grant = await this.earnStepUp(requirement, options?.signal)
      // One retry with the grant. If the server still asks, that answer is the error: no loop.
      return await this.sendOnce(method, path, body, params, { ...options, stepUpGrant: grant.grant })
    }
  }

  private stepUpHandler: StepUpHandler | null = null
  private readonly stepUpPending = new Map<string, Promise<StepUpGrant>>()
  private sessionStepUpGrant: StepUpGrant | null = null

  public setStepUpHandler(handler: StepUpHandler | null): void {
    this.stepUpHandler = handler
  }

  /** Forgets the grants kept in memory. */
  public clearStepUpGrants(): void {
    this.sessionStepUpGrant = null
    this.stepUpPending.clear()
  }

  /**
   * Asks the person to confirm it is them now, before a change that is not a request to the server (turning on the app lock).
   * Only for a `session` action: the grant is kept in memory and serves the session-tier requests that follow. Rejects with
   * `StepUpCancelledError` when the sheet is closed, and with an error when no handler is installed or the action needs a request.
   */
  public async confirmStepUp(actionId: string, signal?: AbortSignal): Promise<StepUpGrant> {
    if (!this.stepUpHandler) throw new Error('No step-up handler is installed.')
    const kept = this.sessionStepUpGrant
    if (kept && kept.action_id === actionId && Date.parse(kept.expires_at) > Date.now() + 2000) return kept
    const answer = await this.get<StepUpMethods>('/auth/step-up/methods', { action_id: actionId }, { stepUp: false, ...(signal ? { signal } : {}) })
    if (answer.tier !== 'session') throw new Error('confirm() is for session-tier actions: the request carries what is being confirmed.')
    return this.earnStepUp({
      action_id: actionId, tier: 'session', max_age_seconds: 300, single_use: false, binding: 'session', request_hash: null, methods: answer.methods,
      summary: 'Confirm it\u2019s you',
    }, signal)
  }

  /** A grant from the app's sheet. Concurrent asks for the same action and request share one sheet. */
  private earnStepUp(requirement: StepUpRequirement, signal?: AbortSignal): Promise<StepUpGrant> {
    const key = `${requirement.action_id}|${requirement.request_hash ?? ''}`
    const pending = this.stepUpPending.get(key)
    if (pending) return pending
    const handler = this.stepUpHandler!
    const quiet: RequestOptions = { stepUp: false, ...(signal ? { signal } : {}) }
    const helpers: StepUpHelpers = {
      ...(signal ? { signal } : {}),
      methods: () => this.get<StepUpMethods>('/auth/step-up/methods', { action_id: requirement.action_id }, quiet),
      start: (method) => this.post<StepUpStarted>('/auth/step-up/start', { action_id: requirement.action_id, ...(requirement.request_hash ? { request_hash: requirement.request_hash } : {}), method }, quiet),
      verify: (input) => this.post<StepUpGrant>('/auth/step-up/verify', input, quiet),
    }
    const run = (async () => {
      try {
        const grant = await handler(requirement, helpers)
        if (!grant) throw new StepUpCancelledError()
        if (grant.tier === 'session') this.sessionStepUpGrant = grant
        return grant
      } finally {
        this.stepUpPending.delete(key)
      }
    })()
    this.stepUpPending.set(key, run)
    return run
  }


  /**
   * Options for a password sign-in call: the caller's options plus `X-Mitumba-App` when the client has a valid `appId`.
   * Any header the caller set under that name is dropped first, so the label always comes from the client.
   */
  withAppId(options?: RequestOptions): RequestOptions | undefined {
    const appId = this.config.appId
    if (typeof appId !== 'string' || !APP_ID_PATTERN.test(appId)) return options
    const headers: Record<string, string> = {}
    for (const [name, value] of Object.entries(options?.headers ?? {})) {
      if (name.toLowerCase() !== APP_ID_HEADER.toLowerCase()) headers[name] = value
    }
    headers[APP_ID_HEADER] = appId
    return { ...options, headers }
  }

  private async sendOnce(
    method: string,
    path: string,
    body?: unknown,
    params?: Record<string, string | number | boolean | undefined>,
    options?: RequestOptions
  ): Promise<Response> {
    // Proactive refresh before ordinary requests. Session establishment/lifecycle endpoints are
    // self-authenticating and must never refresh whichever identity happened to be loaded before.
    if (!isSessionEndpoint(path)) {
      try {
        await this.ensureFreshToken(options)
      } catch (error) {
        // A refresh the server definitively refused means the session is over, exactly as when it
        // is refused after a 401 below. Report it the same way, rather than as a raw internal error
        // the caller cannot recognise. Transient failures (offline, 5xx) still propagate unchanged.
        if (!(error instanceof InvalidRefreshCredentialsError)) throw error
        throw this.sessionOver(error)
      }
    }

    const url = new URL(path, this.config.baseUrl)
    
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) {
          url.searchParams.append(key, String(value))
        }
      }
    }

    const headers = new Headers(options?.headers)
    // The same key goes out on every network retry below, which is what makes the retry safe.
    if (options?.idempotencyKey) headers.set('Idempotency-Key', options.idempotencyKey)
    // A grant the SDK earned for this request. Set after custom headers so a caller cannot smuggle a second one.
    if (options?.stepUpGrant) headers.set(STEP_UP_GRANT_HEADER, options.stepUpGrant)
    if (options?.ifMatch) headers.set('If-Match', /^(?:W\/)?"/u.test(options.ifMatch) ? options.ifMatch : `"${options.ifMatch}"`)
    if (body && !(body instanceof FormData)) {
      headers.set('Content-Type', 'application/json')
    }

    if (this.config.token) {
      // Always wins over a custom header: callers cannot bypass token refresh or impersonate a
      // different session through RequestOptions.
      headers.set('Authorization', `Bearer ${this.config.token}`)
    }

    const init: RequestInit = {
      method,
      headers,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
      signal: options?.signal
    }

    const maxRetries = this.config.maxRetries ?? 3
    let attempt = 0
    let response: Response

    while (true) {
      if (this.config.debug) {
        console.log(`[Mitumba SDK] ${method} ${url.toString()}`)
      }
      
      const startTime = Date.now()
      try {
        response = await fetch(url.toString(), init)
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          throw err
        }
        if (attempt < maxRetries) {
          attempt++
          if (this.config.debug) {
            console.log(`[Mitumba SDK] Network error. Retrying ${method} ${url.toString()} (attempt ${attempt})`)
          }
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100))
          continue
        }
        throw new APIError(0, { error: 'network_error', message: err instanceof Error ? err.message : 'Network request failed' })
      }

      if (this.config.debug) {
        console.log(`[Mitumba SDK] ${method} ${url.toString()} - ${response.status} (${Date.now() - startTime}ms)`)
      }

      if (response.status >= 500 && attempt < maxRetries) {
        attempt++
        if (this.config.debug) {
          console.log(`[Mitumba SDK] ${response.status} error. Retrying ${method} ${url.toString()} (attempt ${attempt})`)
        }
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100))
        continue
      }

      break
    }

    // Handle 401 — attempt refresh and retry. Session endpoints report their own credential errors;
    // refreshing there could silently swap a root and IAM identity.
    if (response.status === 401 && !isSessionEndpoint(path)) {
      const hasRefreshToken = this.config.refreshToken && this.config.refreshToken.length > 0

      if (hasRefreshToken) {
        try {
          await this.handleTokenRefresh(options?.signal)
        } catch (error) {
          if (!(error instanceof InvalidRefreshCredentialsError)) throw error
          throw this.sessionOver(error)
        }
        headers.set('Authorization', `Bearer ${this.config.token}`)
        // Replay failures deliberately propagate unchanged. A successful refresh is not an
        // expired session merely because the network drops or the caller aborts the replay.
        response = await fetch(url.toString(), { ...init, headers })
      } else {
        // No refresh token — session is dead, fire callback immediately
        if (this.config.onAuthExpired) {
          this.config.onAuthExpired()
        }
        throw new APIError(401, { error: 'session_expired', message: 'Session expired. Please log in again.' })
      }
    }

    if (!response.ok) {
      let decoded: unknown
      try {
        decoded = await response.json()
      } catch {
        decoded = null
      }
      throw new APIError(response.status, normalizeAPIErrorResponse(decoded, response.statusText), decoded ?? undefined)
    }

    return response
  }

  /** Tells the app the session is over, with the reason when the server gave one, and builds the error to throw. */
  private sessionOver(refused: InvalidRefreshCredentialsError): APIError {
    const ended = refused.ended
    if (!ended) {
      this.config.onAuthExpired?.()
      return new APIError(401, { error: 'session_expired', message: 'Session expired. Please log in again.' })
    }
    const { message, ...reason } = ended
    this.config.onAuthExpired?.(reason)
    return new APIError(401, { error: 'session_revoked', message }, { error: 'session_revoked', ...ended })
  }

  private async handleTokenRefresh(signal?: AbortSignal): Promise<void> {
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise
    }

    this.isRefreshing = true
    this.refreshPromise = (async () => {
      try {
        const url = new URL(refreshPathForToken(this.config.token), this.config.baseUrl)
        const response = await fetch(url.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: this.config.refreshToken }),
          signal,
        })

        if (response.status === 400 || response.status === 401) {
          // A session signed out from another device says so in the refusal; any other body is just a refusal.
          let refusal: unknown = null
          try {
            refusal = await response.json()
          } catch {
            refusal = null
          }
          const ended = parseSessionEnded(refusal)
          await this.clearToken()
          throw new InvalidRefreshCredentialsError(ended)
        }
        if (!response.ok) {
          let decoded: unknown
          try {
            decoded = await response.json()
          } catch {
            decoded = null
          }
          throw new APIError(response.status, normalizeAPIErrorResponse(decoded, response.statusText || 'Token refresh failed.'))
        }

        let decoded: unknown
        try {
          decoded = await response.json()
        } catch {
          throw new APIError(response.status, { error: 'refresh_response_invalid', message: 'Token refresh returned an invalid response.' })
        }
        if (!isTokenResponse(decoded)) {
          throw new APIError(response.status, { error: 'refresh_response_invalid', message: 'Token refresh returned an invalid response.' })
        }

        this.config.token = decoded.access_token
        this.config.refreshToken = decoded.refresh_token
        await this.tokenStore.setTokens(decoded.access_token, decoded.refresh_token)
        this.config.onTokenRefresh?.({ token: decoded.access_token, refreshToken: decoded.refresh_token })
      } finally {
        this.isRefreshing = false
        this.refreshPromise = null
      }
    })()

    return this.refreshPromise
  }

  public get<T>(path: string, params?: Record<string, string | number | boolean | undefined>, options?: RequestOptions): Promise<T> {
    return this.request<T>('GET', path, undefined, params, options)
  }

  /**
   * A GET whose response is a file (a PDF, an image) rather than JSON. Authentication, refresh,
   * retries and errors are exactly those of {@link get}; an error response still decodes its JSON body.
   */
  public async getFile(path: string, params?: Record<string, string | number | boolean | undefined>, options?: RequestOptions): Promise<FileResponse> {
    const response = await this.send('GET', path, undefined, params, options)
    return {
      blob: await response.blob(),
      contentType: response.headers.get('Content-Type') ?? 'application/octet-stream',
      headers: response.headers,
    }
  }

  public post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('POST', path, body, undefined, options)
  }

  public put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('PUT', path, body, undefined, options)
  }

  public patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('PATCH', path, body, undefined, options)
  }

  public delete<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('DELETE', path, body, undefined, options)
  }
}
