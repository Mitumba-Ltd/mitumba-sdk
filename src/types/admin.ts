import type { MessageReportReason } from './messages'
import type { CollectionFilters } from './search'
import type { CategorySuggestion } from './listings'
import type { IdentityResultCode } from './identity'

export interface BlockedIp {
  ip: string
  reason: string
  blocked_at: string
  expires_at: string
  lifted_at: string | null
  blocked_by_email: string | null
}

export interface SystemStats {
  total_users: number
  total_sellers: number
  total_listings: number
  total_orders: number
  /** Revenue of delivered and completed orders, in whole units of `currency_code`. `0` when `currency_code` is `null`. */
  total_revenue: number
  /** The one currency of `total_revenue`; `null` when there is no revenue yet or it spans more than one currency (read `revenue_by_currency`). */
  currency_code?: string | null
  /** The revenue per currency; amounts of different currencies are never added. */
  revenue_by_currency?: Array<{ currency_code: string; total: number }>
  active_today: number
}

export interface AdminUserListItem {
  id: string
  display_name: string | null
  email: string | null
  phone: string | null
  is_active: boolean
  roles: string[]
  created_at: string
}

export interface AdminUserDetail {
  id: string
  email: string | null
  phone: string | null
  display_name: string | null
  county: string | null
  city_id: string | null
  is_active: boolean
  suspended_at: string | null
  suspension_reason: string | null
  onboarding_completed: number
  email_verified: number
  created_at: string
  roles: string[]
  order_count: number
  seller: { sti_score: number; seller_type: string; verification_status: string } | null
}

export interface AdminStoreListItem {
  id: string
  name: string
  slug: string
  seller_id: string
  is_verified: boolean
  subscription_tier: 'free' | 'pro'
  sti_score: number | null
  created_at: string
}

export interface AdminStoreDetail {
  id: string
  seller_id: string
  name: string
  slug: string
  tagline: string | null
  description: string | null
  category: string | null
  logo_url: string | null
  banner_url: string | null
  city_id: string | null
  subscription_tier: 'free' | 'pro'
  is_verified: boolean
  created_at: string
  updated_at: string
  owner_name: string | null
  owner_email: string | null
  sti_score: number | null
  seller_type: string | null
  verification_status: string | null
  listing_count: number
  order_count: number
}

export interface AdminVerificationItem {
  user_id: string
  seller_type: string
  verification_status: 'unverified' | 'pending' | 'verified' | 'rejected'
  updated_at: string
  verification_submitted_at?: string | null
  verification_decided_at?: string | null
  /** The reason given for the last rejection. */
  verification_note?: string | null
  display_name: string | null
  email: string | null
  phone: string | null
  /** A URL, or a private document id (see `isDocumentId`) read with `admin.getDocument`. */
  id_document_url: string | null
  kra_pin: string | null
}

export interface StiEvent {
  trigger_type: string
  trigger_order_id: string | null
  score_before: number
  score_after: number
  delta: number
  reason: string
  created_at: string
}

export interface AdminListingItem {
  id: string
  title: string
  /** Whole units of `currency_code`. */
  price: number
  /** The currency of `price`: the listing's shop's market's, or `null` when it is not known. */
  currency_code: string | null
  status: 'draft' | 'active' | 'sold' | 'removed'
  photo_verified: boolean
  seller_id: string
  store_id: string | null
  created_at: string
  image_url: string | null
}

export interface AdminOrderListItem {
  id: string
  buyer_id: string
  seller_id: string
  store_id: string | null
  /** Whole units of `currency_code`. */
  total: number
  /** The order's currency. */
  currency_code?: string
  status: string
  created_at: string
  listing_title: string | null
}

export interface AdminOrderDetail {
  id: string
  buyer_id: string
  seller_id: string
  store_id: string | null
  listing_id: string
  amount: number
  delivery_fee: number
  total: number
  /** The currency of `amount`, `delivery_fee` and `total` (whole units). */
  currency_code?: string
  status: string
  city_id: string
  created_at: string
  updated_at: string
  events: unknown[]
  payment: unknown | null
  payout: unknown | null
  dispute: unknown | null
}

export interface AdminPayoutItem {
  id: string
  order_id: string
  seller_id: string
  /** Whole units of `currency_code`. */
  amount: number
  /** The seller's payout currency: the order's. `null` only when the payout's market is unknown. */
  currency_code?: string | null
  provider: string
  status: 'pending' | 'sent' | 'failed'
  on_hold: boolean
  created_at: string
  /**
   * True for a Daraja payout that was submitted (`sent`) but whose provider reference was never
   * stored, so its result cannot be matched. Repair it with `admin.repairPayoutCorrelation()`.
   */
  needs_correlation?: boolean
}

export interface AdminPayoutSummary {
  owed: number
  held: number
  sent_today: number
  /** The one currency of the sums; `null` when there are none or they span several currencies. */
  currency_code?: string | null
  /** The currencies of the payouts summed. */
  currencies?: string[]
}

// ── Refunds ──

export type AdminRefundStatus = 'pending' | 'sent' | 'failed'

export type AdminRefundReason = 'shop_cancelled' | 'handover_missed' | 'dispute_refund' | 'dispute_partial_refund'

/** What a buyer is owed back, sent to the number that paid once an operator sends it. */
export interface AdminRefundItem {
  id: string
  order_id: string
  /** Whole units of `currency_code`. */
  amount: number
  currency_code: string
  reason: AdminRefundReason
  /** `sent` is submitted; it is confirmed once `provider_succeeded_at` is set. */
  status: AdminRefundStatus
  created_at: string
  approved_by: string | null
  approved_at: string | null
  /** The masked number it was sent to. */
  recipient_label: string | null
  provider_ref: string | null
  provider_succeeded_at: string | null
  failure_reason: string | null
  /** The rail the payment was made on. */
  payment_rail: string
  /** For a pending refund: why it cannot be sent from the console, or null when it can. */
  blocked_by: 'sandbox_payment' | 'rail_unsupported' | 'number_not_kept' | null
}

export interface AdminRefundSendResult {
  ok: true
  /** The provider reference once it accepted the transfer. */
  ref?: string
  /** True when the outcome is not known yet; the provider's result settles it. */
  await_confirmation?: boolean
}

// ── Messaging safety reports ──

export type MessageReportStatus = 'open' | 'reviewed' | 'dismissed' | 'actioned'
export type MessageReportOutcome = 'upheld' | 'not_upheld'
export type MessagingSide = 'buyer' | 'store'

/** One reported conversation or message in the safety queue, from `admin.listMessageReports()`. */
export interface AdminMessageReport {
  id: string
  reporter_principal_kind: MessagingSide
  reporter_principal_id: string
  conversation_id: string
  thread_id: string
  message_id: string | null
  subject_kind: 'conversation' | 'message'
  /** The side of the conversation being reported. */
  reported_side: MessagingSide
  reason: MessageReportReason | string
  detail: string | null
  status: MessageReportStatus
  outcome: MessageReportOutcome | null
  created_at: string
  thread_kind: string
  thread_title: string | null
  /** The reported message as delivered (contact details already masked), when one is reported. */
  message_body: string | null
  /** 1 when the platform masked part of the delivered message. */
  body_modified: number | null
  /** The reported principal (a buyer's users.id or a store id). */
  subject_principal_id: string
  /** Masked contact or payment attempts by the reported principal in the last 24 hours. */
  masked_attempts_24h: number
  /** Reports against the reported principal upheld in the last 30 days. */
  upheld_reports_30d: number
  /** `high` once either signal reaches its threshold. It orders the queue; it decides nothing. */
  priority: 'high' | 'standard'
}

export interface AdminMessageReportList {
  data: AdminMessageReport[]
  page: number
  page_size: number
  thresholds: { masked_attempts_24h: number; upheld_reports_30d: number; effect: 'queue_priority_only' }
}

/** One message of the reported thread, as delivered. */
export interface AdminMessageReportThreadMessage {
  id: string
  sender_id: string
  receiver_id: string | null
  body: string
  body_modified: number
  body_policy_version: string | null
  body_policy_notices: string | null
  author_side: MessagingSide | null
  sequence: number | null
  created_at: string
}

/**
 * A report opened for review, from `admin.getMessageReport()`. Opening one is recorded on the audit
 * trail, and so is whether the unmasked original was released.
 */
export interface AdminMessageReportDetail {
  id: string
  reporter_user_id: string
  reporter_principal_kind: MessagingSide
  reporter_principal_id: string
  conversation_id: string
  thread_id: string
  message_id: string | null
  subject_kind: 'conversation' | 'message'
  reported_side: MessagingSide
  reason: MessageReportReason | string
  detail: string | null
  status: MessageReportStatus
  outcome: MessageReportOutcome | null
  resolution_note: string | null
  resolved_by: string | null
  resolved_at: string | null
  created_at: string
  thread_kind: string
  thread_title: string | null
  buyer_id: string
  store_id: string
  /** Up to 100 messages of the thread, oldest first. */
  thread: AdminMessageReportThreadMessage[]
  /** The reported message before masking, when it was masked and may be released; otherwise null. */
  restricted_original: string | null
  restricted_original_available: boolean
}

export interface ResolveMessageReportInput {
  status: Exclude<MessageReportStatus, 'open'>
  /** `upheld` records a risk signal against the reported side; `not_upheld` records none. */
  outcome: MessageReportOutcome
  /** At most 1000 characters. */
  note?: string
}

export interface ResolveMessageReportResult {
  ok: true
  status: Exclude<MessageReportStatus, 'open'>
  outcome: MessageReportOutcome
  /** True when the same resolution had already been recorded (a safe retry). */
  deduplicated: boolean
}

export interface AdminReport {
  id: string
  reporter_id: string
  target_type: 'listing' | 'review' | 'store' | 'user'
  target_id: string
  reason: string
  detail: string | null
  status: 'open' | 'reviewed' | 'dismissed' | 'actioned'
  created_at: string
}

export interface AdminVaziOutfit {
  id: string
  name: string
  seed_listing_id: string
  render_status: string
  removed: boolean
  item_count: number
  /** Whole units of `currency_code`. */
  total_price: number
  /** The currency of `total_price`: the seed listing's shop's market's, or `null` when it is not known. */
  currency_code: string | null
  engagement_impressions: number
  engagement_clicks: number
  engagement_purchases: number
  assembled_at: string
}

export interface CreateReportInput {
  target_type: 'listing' | 'review' | 'store' | 'user'
  target_id: string
  reason: 'counterfeit' | 'offensive' | 'spam' | 'scam' | 'other'
  detail?: string
}


// ── Scoped admin access ───────────────────────────────────────────────────────

export type AdminPermission =
  | 'admin:read'
  | 'users:moderate'
  | 'ip:block'
  | 'listings:moderate'
  | 'orders:transition'
  | 'payouts:disburse'
  | 'sellers:verify'
  | 'recovery:review'
  | 'broadcast:send'
  | 'clients:manage'
  | 'oidc:rotate_keys'
  | 'roles:grant'
  | 'audit:read'
  | 'library:read_all'
  | 'categories:manage'

export type AdminAuthStrength = 'password' | 'sms' | 'email' | 'totp' | 'app_approval' | 'passkey'

export interface AdminRolePreset {
  id: string
  name: string
  description: string
  permissions: AdminPermission[]
  sensitive: boolean
}

export interface AdminPermissionDescription {
  permission: AdminPermission
  requires_strength: AdminAuthStrength | null
}

export interface OperatorPermissionGrant {
  permission: AdminPermission
  granted_at: string
  granted_by: string | null
}

export interface AdminOperator {
  id: string
  email: string
  display_name: string | null
  permissions: OperatorPermissionGrant[]
}

/** Who performed an audited action, resolved from its operator subject. */
export interface AdminAuditActor {
  /** `user`: root / platform operator (users.id). `iam`: an IAM principal. `unknown`: not resolvable. */
  type: 'user' | 'iam' | 'unknown'
  email: string | null
  display_name: string | null
  /** The IAM principal's organization; null for platform operators. */
  organization: { id: string; alias: string | null; name: string | null } | null
}

export interface AdminAuditEntry {
  id: string
  /** Operator subject: users.id or iam:<iam_users.id>. */
  actor_id: string
  action: string
  target_type: string
  target_id: string | null
  detail: string | null
  created_at: string
  /** Present from the attributed audit trail onward. */
  actor?: AdminAuditActor
}

/** Filters for {@link AdminModule.listAuditLog}. All exact matches; `since`/`until` are ISO timestamps. */
export interface AdminAuditQuery {
  limit?: number
  actor?: string
  action?: string
  target_type?: string
  target_id?: string
  since?: string
  until?: string
  /** `next_cursor` from the previous page. */
  before?: string
}

export interface PendingPayoutApproval {
  id: string
  order_id: string
  seller_id: string
  seller_email: string
  seller_name: string | null
  /** Whole units of `currency_code`. */
  amount: number
  /** The payout's currency: the order's. `null` only when the payout's market is unknown. */
  currency_code?: string | null
  created_at: string
  order_status: string | null
  fulfilled_at: string | null
  received_at: string | null
  dispute_count: number
  prior_payouts: number
  active_restrictions: number
  /** Present once a finance operator has approved it; item stays in the queue until disbursed. */
  approved_at: string | null
  approved_by: string | null
  hold_reason: string | null
  held_at: string | null
}

/** A wholesale application's review outcome. `verified` stays the trading gate. */
export type WholesaleReviewStatus = 'pending' | 'approved' | 'rejected'

export interface AdminWholesalePendingStore {
  id: string
  name: string
  seller_id: string
  review_status?: WholesaleReviewStatus
  /** Operator subject (users.id or iam:<id>) who last reviewed it. */
  reviewed_by?: string | null
  reviewed_at?: string | null
  /** Rejection reason, also shown to the seller. */
  review_note?: string | null
  /** Each a URL, or a private document id (see `isDocumentId`) read with `admin.getDocument`. */
  verification_photos?: string[]
  [key: string]: unknown
}

// ── Identity provider: sign-in clients and signing keys ──

/** `public` clients (browser SPAs, mobile) use PKCE and have no secret; `confidential` clients have a server-side secret. */
export type OAuthClientType = 'public' | 'confidential'

/** `first_party_implicit` skips the consent screen; `first_party_consent` shows it. */
export type OAuthClientTrustLevel = 'first_party_implicit' | 'first_party_consent'

/** A registered sign-in (relying-party) client as listed by `admin.listOAuthClients()`. Never carries a secret. */
export interface OAuthClientSummary {
  client_id: string
  name: string
  client_type: OAuthClientType
  trust_level: OAuthClientTrustLevel
  is_active: boolean
  created_at: string
  updated_at: string
}

/** A client with its exact-match redirect-URI allow-list and permitted scopes. */
export interface OAuthClient extends OAuthClientSummary {
  redirect_uris: string[]
  scopes: string[]
}

export interface RegisterOAuthClientInput {
  name: string
  client_type: OAuthClientType
  trust_level: OAuthClientTrustLevel
  /** Exact-match allow-list. Can be set later with `setOAuthClientRedirectUris()`. */
  redirect_uris?: string[]
  /** Scopes the client may request. Can be set later with `setOAuthClientScopes()`. */
  scopes?: string[]
}

/**
 * A newly registered client. `client_secret` is present only for a confidential client and is
 * returned exactly once — it is stored hashed and can never be read back.
 */
export interface RegisteredOAuthClient extends OAuthClient {
  client_secret?: string
}

/** One OIDC signing key's metadata. Key material is never exposed. */
export interface OidcSigningKey {
  kid: string
  alg: string
  /** `current` signs; `previous` still verifies (published in JWKS); `retired` is neither. */
  status: 'current' | 'previous' | 'retired'
  created_at: string
  rotated_at: string | null
}

// ── Operations library ──

export type LibraryKind = 'runbook' | 'routine' | 'incident' | 'reference'
/** The coarse label of a schedule: its most frequent rule. */
export type LibraryCadence = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'

export type LibraryWeekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

/** Part of the year, MM-DD to MM-DD inclusive. `from` after `to` wraps the new year. */
export interface LibrarySeason {
  from: string
  to: string
}

/** One rule of a routine's schedule. Every day is East Africa Time. */
export type LibraryScheduleRule =
  | { every: 'daily'; during: LibrarySeason | null }
  | { every: 'weekdays'; during: LibrarySeason | null }
  | { every: 'weekly'; weekday: LibraryWeekday; during: LibrarySeason | null }
  | { every: 'monthly'; day: number | 'last'; during: LibrarySeason | null }
  | { every: 'quarterly'; day: number | 'last' }
  | { every: 'yearly'; date: string }

/** When a routine is due: on any day at least one rule matches. */
export interface LibrarySchedule {
  rules: LibraryScheduleRule[]
  /** The rules in plain words, e.g. "Every Monday". */
  label: string
  /** Days ahead of a monthly, quarterly or yearly due day the audience is reminded; 0 for none. */
  noticeDays: number
  /** Days after the due day before an unrecorded occurrence is escalated; null uses each rule's default. */
  graceDays: number | null
}

/** Where one occurrence of a routine stands. `missed` occurrences may still be recorded, as late. */
export type LibraryOccurrenceStatus = 'upcoming' | 'due' | 'missed' | 'done'

/** Who recorded an occurrence: a users.id or `iam:<id>`, with their name and address when known. */
export interface LibraryCompleter {
  subject: string
  name: string | null
  email: string | null
}

/** One due day of a routine. */
export interface LibraryOccurrence {
  /** YYYY-MM-DD. */
  dueOn: string
  status: LibraryOccurrenceStatus
  /** YYYY-MM-DD: the last day it may be recorded before it counts as missed. */
  graceEndsOn: string
  completedAt: string | null
  completedBy: LibraryCompleter | null
  note: string | null
}

/** Where a scheduled routine stands today. */
export interface LibraryRoutineState {
  /** The latest due day on or before today, or null when none falls in the lookback. */
  current: LibraryOccurrence | null
  /** YYYY-MM-DD, or null when no due day falls within a year. */
  nextDueOn: string | null
  /** Missed and still unrecorded occurrences (since tracking began, at most 45 days back). */
  missedCount: number
}

/** The result of `admin.completeLibraryOccurrence()`. */
export interface LibraryOccurrenceRecorded {
  ok: true
  occurrence: LibraryOccurrence
}

/** A library document as listed by `admin.listLibrary()`. Never includes the body. */
export interface LibraryDocumentSummary {
  slug: string
  title: string
  summary: string
  kind: LibraryKind
  /** The permissions that may read this document (any one of them suffices). */
  audience: AdminPermission[]
  owner: string
  /** How often a routine is carried out, coarsely; null when the document has no schedule. */
  cadence: LibraryCadence | null
  /** When the routine is due; null when the document has no schedule. */
  schedule: LibrarySchedule | null
  /**
   * Where the routine stands today. Null for an unscheduled document, and also when the worker
   * cannot read routine state at the moment (the document itself is still served).
   */
  routine: LibraryRoutineState | null
  /** How often the document itself must be re-checked. */
  reviewEveryDays: number
  /** YYYY-MM-DD. */
  lastReviewed: string
  /** YYYY-MM-DD: `lastReviewed` plus `reviewEveryDays`. */
  reviewDueOn: string
  /** True once `reviewDueOn` has passed. */
  reviewOverdue: boolean
}

/** One library document with its markdown body, from `admin.getLibraryDocument()`. */
export interface LibraryDocument extends LibraryDocumentSummary {
  markdown: string
  /** Recent occurrences, newest first, starting with the next due day. Empty when unscheduled. */
  occurrences: LibraryOccurrence[]
  /** True when the caller's role is in the audience, so they may record occurrences as done. */
  can_record: boolean
}

export interface LibraryListing {
  /** Only the documents the caller may read. */
  documents: LibraryDocumentSummary[]
  /** True when the caller holds `library:read_all` and so sees every document. */
  can_read_all: boolean
}

// ── Platform settings ──

export type PlatformSettingKind = 'boolean' | 'domains' | 'text' | 'choice' | 'number' | 'recipients'
export type PlatformSettingGroup = 'Sign-in' | 'Operator access' | 'Notifications' | 'Messaging' | 'Payments' | 'Wholesale' | 'Other'

/** One platform setting with its current value, from `admin.listSettings()`. */
export interface PlatformSetting {
  key: string
  label: string
  description: string
  group: PlatformSettingGroup
  kind: PlatformSettingKind
  /** True when `admin.changeSetting()` may change it (with `roles:grant` and a recent passkey). */
  editable: boolean
  /** What changing it does to real people; shown before a change. */
  warning?: string
  /** For read-only settings: where they are changed instead. */
  managedBy?: string
  /** Shown when the setting has never been set. */
  defaultValue?: string
  /** `choice`: the allowed values, in the order to offer them. */
  options?: string[]
  /** `number`: whole numbers from `min` to `max`, inclusive. */
  min?: number
  max?: number
  /** `number`: what the number counts, e.g. "KES" or "per person per day". */
  unit?: string
  /** The current value, or null when never set (the default applies). */
  value: string | null
  is_default: boolean
  changed_at: string | null
  changed_by: string | null
  reason: string | null
  /** How many times it has been set. */
  changes: number
}

export interface PlatformSettingChange {
  id: string
  key: string
  value: string
  changed_by: string
  reason: string | null
  effective_at: string
}

export interface PlatformSettingDetail {
  setting: PlatformSetting
  /** Newest first, at most 50. */
  history: PlatformSettingChange[]
}

export interface ChangePlatformSettingInput {
  value: string
  /** Why, in 3 to 500 characters. Recorded with the change and on the audit trail. */
  reason: string
}

export interface ChangePlatformSettingResult {
  ok: true
  /** True when the value was already this; nothing was recorded. */
  unchanged: boolean
  setting: PlatformSetting
}

/** From `admin.sendTestNotification()`. */
export interface SendTestNotificationResult {
  queued: true
  /** The published event message id, for tracing. */
  id: string
  /** The caller: a user id, or `iam:<id>`. */
  recipient: string
  /** Presses in the same minute share this key and produce one test. */
  idempotency_key: string
}

// ── Category tree (console) ─────────────────────────────────────────────────────────────────────

/** A category as the console's write routes return it. `new_only` is this node's own rule. */
export interface AdminCategory {
  id: string
  name: string
  slug: string
  section: 'fashion' | 'home'
  new_only: boolean
  parent_id: string | null
  path: string
  depth: number
  position: number
  status: 'active' | 'retired'
  /** The curated picture, or null. */
  image_url: string | null
}

export interface CreateCategoryInput {
  parent_id: string
  /** 1 to 60 characters. */
  name: string
  /** Also the id, which never changes. Default: the name in lowercase with hyphens. */
  slug?: string
  /** Default: after its last sibling. */
  position?: number
  new_only?: boolean
  /** A picture under `https://cdn.mitumba.stanl.ink/app-assets/images/category-images/`. */
  image_url?: string
}

export interface UpdateCategoryInput {
  name?: string
  slug?: string
  position?: number
  new_only?: boolean
  /** Null removes the curated picture. */
  image_url?: string | null
}

export interface MoveCategoryInput {
  parent_id: string
  /** Default: after its new last sibling. */
  position?: number
}

// ── Category attributes (console) ──────────────────────────────────────────────────────────────

export interface AdminAttributeValue {
  id: string
  attribute_id: string
  slug: string
  label: string
  hex: string | null
  aliases: string[]
  parent_value_id: string | null
  position: number
  status: 'active' | 'retired'
}

export interface AdminAttributeLink {
  category_id: string
  attribute_id: string
  requirement: 'required' | 'recommended' | 'optional'
  reason: string | null
  position: number
}

export interface AdminAttribute {
  id: string
  label: string
  type: 'single' | 'multi' | 'text' | 'number'
  unit: string | null
  filterable: boolean
  can_be_option: boolean
  depends_on: string | null
  position: number
  status: 'active' | 'retired'
  values: AdminAttributeValue[]
  /** The nodes it is attached to, with how strongly each asks for it. */
  categories: AdminAttributeLink[]
}

export interface AdminSizeSystem {
  id: string
  label: string
  short_label: string
  position: number
  status: 'active' | 'retired'
  sizes: string[]
}

export interface AdminAttributeCatalogue {
  attributes: AdminAttribute[]
  size_systems: AdminSizeSystem[]
}

export interface CreateAttributeInput {
  /** Lowercase letters, digits and underscores, e.g. `neckline`. Never changes. */
  id: string
  label: string
  type: 'single' | 'multi' | 'text' | 'number'
  /** Only for a number. */
  unit?: string
  filterable?: boolean
  can_be_option?: boolean
  depends_on?: string
}

export interface CreateAttributeValueInput {
  label: string
  slug?: string
  /** `#RRGGBB`, uppercase. */
  hex?: string
  /** Other spellings that mean this value. */
  aliases?: string[]
  /** Required for an attribute that depends on another (a model's brand value id). */
  parent_value_id?: string
  position?: number
}

/** The new value, and how many typed values were filed under it. */
export interface CreatedAttributeValue extends Omit<AdminAttributeValue, 'status'> {
  status: 'active'
  filed: number
}

export interface UpdateAttributeValueInput {
  label?: string
  hex?: string | null
  aliases?: string[]
  position?: number
  status?: 'active' | 'retired'
}

export interface TypedAttributeValues {
  attribute_id: string
  /** What sellers typed (lowercased) that matches no value, most used first, up to 50. */
  data: Array<{ value: string; listings: number }>
}

export interface SetCategoryAttributeInput {
  requirement: 'required' | 'recommended' | 'optional'
  reason?: string | null
  position?: number
}

export interface AddSizeInput {
  value: string
  position?: number
}

export interface AdminSize {
  id: string
  system_id: string
  value: string
  position: number
}

/** One day of `getStatsTimeseries`. */
export interface StatsTimeseriesPoint {
  day: string
  value: number
  /** ISO 4217 currency of `value` (whole units) on a `gmv` point; absent on counts and when the answer names none. */
  currency_code?: string
}

/** A collection as operators see it, retired ones included. */
export interface AdminCollection {
  id: string
  slug: string
  name: string
  description: string | null
  image_url: string | null
  category_id: string | null
  filters: CollectionFilters
  /** The market whose currency `filters.min_price` and `filters.max_price` are in. Absent or null when none is recorded. */
  market_code?: string | null
  featured: boolean
  position: number
  status: 'active' | 'retired'
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface CreateCollectionInput {
  /** 2 to 60 characters. */
  name: string
  /** The link, `/c/<slug>`: lowercase letters, digits and dashes. Made from the name when left out. */
  slug?: string
  /** Up to 300 characters. */
  description?: string | null
  /** An https link. */
  image_url?: string | null
  /** Its results come from this category's whole branch. */
  category_id?: string | null
  filters?: CollectionFilters
  /** The market whose currency `min_price` and `max_price` are in. */
  market_code?: string | null
  /** Shown on the home page. */
  featured?: boolean
}

/** Only the fields given change; null clears a field. */
export type UpdateCollectionInput = Partial<CreateCollectionInput>

export type ServiceUpdateAudience = 'everyone' | 'buyers' | 'sellers' | 'county'

export interface ServiceUpdateInput {
  /** Up to 80 characters. */
  title: string
  /** Up to 300 characters. */
  body: string
  audience: ServiceUpdateAudience
  /** With `county`: the county name. */
  county?: string
  /**
   * With `county`: the market whose region `county` names (a code from `markets.list`). Optional only while the region name belongs to
   * one market; a name two markets share is refused until this is given.
   */
  market_code?: string
  /** 1 to 168. Defaults to 6. */
  duration_hours?: number
}

export interface ServiceUpdate {
  id: string
  title: string
  body: string
  audience: ServiceUpdateAudience
  county: string | null
  duration_hours: number
  /** An update to everyone waits for a second operator. A live one past `ends_at` reads as ended. */
  status: 'pending_approval' | 'live' | 'ended' | 'rejected'
  recipients: number | null
  created_by: string
  approved_by: string | null
  ended_by: string | null
  created_at: string
  published_at: string | null
  ends_at: string | null
  ended_at: string | null
}

// -- Category suggestions (console) --

export interface AdminCategorySuggestion extends CategorySuggestion {
  store_name: string | null
  seller_id: string
  /** The parent's place in the tree, root first, e.g. `["Fashion", "Shoes"]`. Empty when there is no parent. */
  parent_path: string[]
}

export type DecideCategorySuggestionInput =
  | { outcome: 'added'; category: CreateCategoryInput; note?: string | null }
  | { outcome: 'existing'; category_id: string; note?: string | null }
  | { outcome: 'declined'; note?: string | null }

// -- Moderation: a listing with its options and variants --

export interface ModerationListing {
  id: string
  title: string
  description: string | null
  status: string
  /** Whole units of `currency_code`; so is each variant's `price`. */
  price: number
  /** The currency of the prices: the listing's shop's market's, or `null` when it is not known. */
  currency_code: string | null
  condition: string | null
  category_id: string | null
  category_name: string | null
  store_id: string | null
  store_name: string | null
  seller_id: string
  created_at: string
  images: Array<{ position: number; url: string }>
  options: Array<{
    id: string
    name: string
    position: number
    values: Array<{ id: string; label: string; hex: string | null; image_url: string | null; sellers_choice: boolean }>
  }>
  variants: Array<{ id: string; label: string; sku: string | null; price: number; stock: number; status: string }>
}

// -- Search console --

export interface SearchSynonym {
  term: string
  canonical: string
  created_at: string
}

/** Each weight is 0 to 10. */
export interface SearchRankingWeights {
  relevance: number
  trust: number
  freshness: number
  stock: number
  photos: number
  conversion: number
}

/** The saved weights, or `null` weights while none are saved (search then uses its defaults). */
export interface SearchRanking {
  weights: SearchRankingWeights | null
  updated_at: string | null
}

export interface SearchReportQuery {
  query: string
  searches: number
}

export interface SearchReport {
  /** The start of the window (ISO 8601). */
  since: string
  searches: number
  zero_results: number
  clicked: number
  corrected: number
  relaxed: number
  /** Queries that found nothing, most searched first, up to 50. */
  zero_result_queries: SearchReportQuery[]
  /** Queries with results that were rarely clicked (searched 5+ times, under 10% clicked), up to 50. */
  low_click_queries: Array<SearchReportQuery & { clicks: number }>
}

/** Which identity checks to list. `decided` is passed and failed together. Defaults to `review`. */
export type IdentityCheckListStatus = 'pending' | 'passed' | 'failed' | 'review' | 'unavailable' | 'decided'

/** One identity check in the operator queue. The ID number is never returned, only its last three characters. */
export interface AdminIdentityCheck {
  id: string
  user_id: string
  tier: 1 | 2
  provider: string
  document_type: 'national_id' | 'alien_id' | 'passport'
  id_number_last3: string
  status: 'pending' | 'passed' | 'failed' | 'review' | 'unavailable'
  result_code: string | null
  /** A private document id, read with `admin.getDocument`. */
  manual_document_id: string | null
  attempts: number
  created_at: string
  decided_at: string | null
  decided_by: string | null
  seller_name: string | null
  seller_email: string | null
  seller_phone: string | null
  seller_identity_tier: 0 | 1 | 2
  review_reason: 'name_mismatch' | 'no_source' | 'manual_document' | 'partner_unavailable'
  name_check: {
    status: 'matched' | 'mismatch' | 'unavailable'
    /** The id of where the answer came from. Open: a market names its own sources; read `source_label` for what to show. */
    source: string
    /** What the market's rules call the source, for an operator to read. Null for a source no rule names (show the id). Absent only when the backend predates the field. */
    source_label?: string | null
    legal_name: string
    checked_at: string
  } | null
}

export interface ApproveIdentityCheckInput {
  /** The name the operator read on the document. */
  registered_name: string
  over_18: boolean
}

export interface RejectIdentityCheckInput {
  result_code: IdentityResultCode
  reason: string
}

/** The body that refuses a wholesale application. At least one of `reason` or a non-blank part note is required. */
export interface RejectWholesaleApplicationInput {
  /** The overall reason, 1 to 1000 characters. With part notes only, it is the notes joined in part order. */
  reason?: string
  /** A note for each part that needs changing, each at most 500 characters. */
  part_notes?: Partial<Record<'business' | 'store' | 'depot' | 'proof' | 'agreement', string>>
}