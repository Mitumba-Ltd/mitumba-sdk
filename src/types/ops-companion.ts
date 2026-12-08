/** Secrets that link a device to an operator account: show `qr`, or let the person type `fallback_code`. */
export interface OpsLinkSecrets {
  qr: string
  token: string
  fallback_code: string
  expires_at: string
}

/** A started link attempt, waiting for the emailed code. */
export interface OpsLinkStart {
  link_attempt_id: string
  code_expires_at: string
}

/** The state of a link attempt. */
export type OpsLinkWait =
  | { status: 'pending' | 'code_expired' | 'expired' | 'cancelled' }
  | { status: 'linked'; device: OpsDevice | null }

/** A device linked to an operator account. */
export interface OpsDevice {
  id: string
  name: string
  model: string | null
  os: 'android' | 'ios' | null
  app_version: string | null
  remember: boolean
  linked_at: string
  last_seen_at: string
}

/** The operator account a device is linked to. */
export interface OpsAccount {
  name: string
  email: string
  org_id: string
}

/** Tokens for a linked device. */
export interface OpsDeviceSession {
  access_token: string
  refresh_token: string
  expires_in: number
  refresh_expires_at: string
}

/** Result of linking a device. */
export interface OpsLinkedDevice extends OpsDeviceSession {
  device_id: string
  account: OpsAccount
}

/** Proof of a fresh passkey check, from `iam.stepUpPasskeyFinish`. */
export interface OpsProofInput {
  proof: string
}

/** The emailed code that unlocks the link secrets. */
export interface VerifyOpsLinkEmailInput {
  code: string
}

/** Linked devices, with the most an account may link. */
export interface OpsDeviceList {
  data: OpsDevice[]
  limit: number
}

/** Input to link a device. Send exactly one of `token` and `code`. */
export interface OpsLinkDeviceInput {
  token?: string
  code?: string
  /** SubjectPublicKeyInfo, base64, ECDSA P-256. */
  public_key: string
  /** Over `opsCompanionMessages.link(token or normalised code)`. */
  signature: string
  name: string
  model?: string
  os?: 'android' | 'ios'
  app_version?: string
  remember: boolean
  attestation?: { kind: 'play_integrity' | 'app_attest'; payload: string }
  /** The device's push token (`ExponentPushToken[...]`), so alerts reach it. */
  push_token?: string
}

/** Input to ask for a refresh nonce. */
export interface OpsRefreshNonceInput {
  device_id: string
  refresh_token: string
}

/** A single-use nonce to sign for a refresh. */
export interface OpsRefreshNonce {
  nonce: string
  expires_in: number
}

/** Input to refresh a device session. `signature` is over `opsCompanionMessages.refresh(device_id, nonce)`. */
export interface OpsRefreshInput extends OpsRefreshNonceInput {
  nonce: string
  signature: string
}

/** The signed-in device and its account. */
export interface OpsMe {
  account: OpsAccount
  device: OpsDevice
}

/** Input to change this device's settings. */
export interface UpdateOpsDeviceInput {
  name?: string
  remember?: boolean
  /** The device's push token (`ExponentPushToken[...]`), or null to stop pushes. */
  push_token?: string | null
}

// ── Operator alerts ──

/** What an operator alert is about. The app groups alerts by kind. */
export type OpsAlertKind =
  | 'payout_approval' | 'broadcast_approval' | 'account_security' | 'service_status' | 'channel_budget'
  | 'deliveries_failing' | 'reports_to_review' | 'library_routine' | 'test'

/** How urgently an alert interrupts. */
export type OpsAlertPriority = 'critical' | 'high' | 'normal'

/** One alert on a linked device's timeline. Text is already redacted for a phone. */
export interface OpsAlert {
  id: string
  kind: OpsAlertKind
  priority: OpsAlertPriority
  title: string
  line: string
  /** The console page that handles it, to open in a browser. */
  console_path: string
  /** Events folded into this alert. */
  count: number
  created_at: string
  updated_at: string
  seen_by_me: boolean
  seen_at: string | null
  handled_at: string | null
  /** This alert reached the device because nobody else had seen it. */
  escalated: boolean
  follow_up: { next_reminder_at: string; reminders_sent: number } | null
}

export interface OpsAlertPage {
  data: OpsAlert[]
  /** Pass back as `cursor` for the next page. Opaque. */
  next_cursor: string | null
  limit: number
}

export interface ListOpsAlertsQuery {
  cursor?: string
  /** Only alerts not seen and not handled. */
  unseen?: boolean
  kind?: OpsAlertKind
}

/** Another operator who has seen the alert: first name only. */
export interface OpsAlertSeenBy {
  name: string
  at: string
}

export interface OpsAlertHistoryEntry {
  at: string
  action: string
  detail: string | null
}

export interface OpsAlertDetail extends OpsAlert {
  seen_by: OpsAlertSeenBy[]
  history: OpsAlertHistoryEntry[]
}

export interface MarkOpsAlertSeenInput {
  /** `push_tap` when the device opened the alert from its notification. Defaults to `app`. */
  via?: 'app' | 'push_tap'
}

export interface OpsAlertSeenResult {
  already_seen: boolean
}

export interface OpsQuietHours {
  enabled: boolean
  /** `HH:MM`, local to `time_zone`. May wrap midnight. */
  start: string
  end: string
  /** IANA time zone, e.g. `Africa/Nairobi`. */
  time_zone: string
}

export interface OpsAlertPreferences {
  kinds: Array<{ kind: OpsAlertKind; on: boolean; locked: boolean; default_on: boolean }>
  quiet_hours: OpsQuietHours
  on_call: boolean
}

export interface UpdateOpsAlertPreferencesInput {
  /** Kinds to switch on or off. A locked kind can't be switched off (`409 kind_locked`). */
  kinds?: Partial<Record<OpsAlertKind, boolean>>
  quiet_hours?: OpsQuietHours
}

export interface OpsAlertPreferencesResult {
  preferences: OpsAlertPreferences
}

export interface ListOpsAlertHistoryQuery {
  /** Another operator (`iam:<id>`); defaults to the signed-in operator. */
  recipient?: string
  event_id?: string
  cursor?: string
}

export interface OpsAlertHistoryItem extends OpsAlert {
  recipient: string
  event_type: string
  seen_via: 'app' | 'push_tap' | 'console' | null
  events: Array<{ event_id: string; subject: string | null; created_at: string; handled_at: string | null }>
  deliveries: Array<{ id: string; event_id: string; status: string; reason: string | null; attempts: number; error_code: string | null; created_at: string; updated_at: string }>
  history: OpsAlertHistoryEntry[]
  seen_by: OpsAlertSeenBy[]
}

export interface OpsAlertHistoryPage {
  data: OpsAlertHistoryItem[]
  next_cursor: string | null
}
