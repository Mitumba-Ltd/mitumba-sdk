import type { TokenStore } from './token-store'
import type { WebSocketFactory } from './types/messages-v2'
import type { SessionEnded } from './types/auth'
import type { StepUpHandler } from './types/step-up'

export interface MitumbaClientConfig {
  baseUrl: string
  debug?: boolean
  maxRetries?: number

  /**
   * Optional access token for authenticated requests.
   */
  token?: string

  /**
   * Optional refresh token. If provided, the client can automatically refresh
   * the access token when encountering a 401 response.
   */
  refreshToken?: string

  /**
   * Callback invoked when the token is automatically refreshed.
   * Useful for persisting the new tokens.
   */
  onTokenRefresh?: (tokens: { token: string; refreshToken: string }) => void

  /**
   * Callback invoked when the refresh token is invalid/expired and the user
   * needs to re-authenticate. Only fires when session is truly dead. When the server says the session was
   * signed out from another device, the reason is passed (see `SessionEnded`); otherwise nothing is.
   */
  onAuthExpired?: (ended?: SessionEnded) => void

  /**
   * Optional isomorphic WebSocket factory. Defaults to globalThis.WebSocket when available.
   */
  webSocketFactory?: WebSocketFactory

  /**
   * Custom token store for persisting tokens. Defaults to IndexedDB in browsers,
   * in-memory elsewhere. Pass your own implementation for custom persistence.
   */
  tokenStore?: TokenStore

  /**
   * The app's step-up sheet. When a request is refused with `403 step_up_required`, the SDK calls it, then retries
   * that request once with the grant it returns. Can also be set later with `sdk.stepUp.setHandler`.
   */
  stepUp?: StepUpHandler

  /**
   * The app this client belongs to, for example `'seller'`. Sent as `X-Mitumba-App` on password sign-in
   * (`auth.login`, `auth.verify2FA`) so the person's session list shows which app a session belongs to.
   * Lowercase letters, digits, `-` and `_`, 1 to 40 characters; any other value is ignored. A label only: it grants nothing.
   */
  appId?: string
}

export interface APIErrorResponse {
  error: string
  message?: string
  details?: unknown
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  page_size: number
  has_more: boolean
}

export * from './types/auth'
export * from './types/listings'
export * from './types/quote-threads'
export * from './types/search'
export * from './types/orders'
export * from './types/pay'
export * from './types/logistics'
export * from './types/markets'
export * from './types/vazi'
export * from './types/messages'
export * from './types/messages-v2'
export * from './types/notifications'
export * from './types/stores'
export * from './types/payouts'
export * from './types/teams'
export * from './types/reviews'
export * from './types/wishlists'
export * from './types/cart'
export * from './types/checkouts'
export * from './types/settings'
export * from './types/mailer'
export * from './types/businesses'
export * from './types/admin'
export * from './types/disputes'
export * from './types/documents'
export * from './types/wholesale'
export * from './types/iam'
export * from './types/onboarding'
export * from './types/identity'
export * from './types/ops-companion'
export * from './types/push'

/** A successful response whose body is a file rather than JSON. */
export interface FileResponse {
  blob: Blob
  /** The response's Content-Type, or application/octet-stream when it gave none. */
  contentType: string
  /** Every response header, for metadata such as Content-Disposition. */
  headers: Headers
}

export interface RequestOptions {
  signal?: AbortSignal
  /**
   * Additional request headers for one-off protocol credentials such as X-Root-Setup-Secret.
   *
   * Authorization is always overwritten by the SDK's token handling, so a caller cannot bypass
   * refresh/session semantics through this escape hatch.
   */
  headers?: Record<string, string>
  /**
   * Sent as `Idempotency-Key`. Use one per queued write, made once with `createIdempotencyKey()` and kept
   * until the write is confirmed: the server does the write once and answers a repeat with the first answer
   * (24 hours). The SDK's own network retries reuse it. Only the writes the server lists accept it; elsewhere it is ignored.
   */
  idempotencyKey?: string
  /**
   * Sent as `If-Match` (quoted when it is not): the `updated_at` of the copy an edit was made from. A listing edit
   * against a changed copy is refused with `409 listing_changed` carrying the server copy (`isStaleListingEdit`).
   */
  ifMatch?: string
  /** Set `false` to get the raw `step_up_required` error instead of opening the step-up sheet. */
  stepUp?: false
  /** A grant earned for this request (the header the server reads). Normally the SDK sets it. */
  stepUpGrant?: string
}
