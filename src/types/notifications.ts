/** Known notification types. Other values may appear; treat them as `system`. */
export type NotificationType =
  | 'order' | 'message' | 'price_drop' | 'offer' | 'payout' | 'system'
  | 'order_update' | 'dispute' | 'new_listing' | 'announcement'

/** Where a notification or one of its actions leads: an app route, or an https URL. */
export type NotificationLink = { route: string } | { url: string }

export interface NotificationAction {
  label: string
  link: NotificationLink
}

/** Notification category, as shown in notification settings. */
export type NotificationCategory = 'account' | 'orders' | 'payments' | 'messages' | 'store' | 'deals' | 'announcements' | 'operations'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string
  /** JSON text. When present on newer notifications: `{ link, actions }`. */
  data?: string | null
  /** @deprecated Never sent. Use `data`, or `link` and `actions`. */
  metadata?: string | null
  read_at: string | null
  created_at: string
  /** A picture for the row (an absolute URL), or null. Sent on inbox rows; absent from an older server. */
  image?: string | null
  /** Present on newer notifications. */
  category?: NotificationCategory
  /** The catalogue event, e.g. `order.shipped`. */
  event_type?: string
  /** At most two. */
  actions?: NotificationAction[]
  link?: NotificationLink | null
  /** How many events were collapsed into this one notification. */
  count?: number
}

/** A pop-up (flash) notification's details, on stream items that carry one. */
export interface NotificationFlash {
  kind: 'security' | 'approval' | 'account_action' | 'service_status' | 'announcement'
  surfaces: Array<'web' | 'mobile' | 'console'>
  requiresAnswer: boolean
  answers: Array<{ id: string; label: string }>
  expiresAt: string
  state: 'pending' | 'dismissed' | 'answered' | 'expired'
  answer: string | null
}

/** A notification as the live stream delivers it. */
export interface NotificationStreamItem {
  id: string
  type: string
  category: NotificationCategory
  title: string
  body: string
  image: string | null
  actions: NotificationAction[]
  link: NotificationLink | null
  count: number
  createdAt: string
  readAt: string | null
  flash: NotificationFlash | null
}

export type NotificationStreamFrame =
  | { type: 'hello'; unread: number; flash: NotificationStreamItem | null }
  | { type: 'item'; item: NotificationStreamItem; unread: number }
  | { type: 'read'; ids: string[] | 'all'; unread: number }
  | { type: 'flash'; flash: NotificationStreamItem }
  | { type: 'flash_resolved'; id: string; unread: number }

export type NotificationStreamState = 'closed' | 'connecting' | 'open' | 'reconnecting' | 'failed'

export interface NotificationStreamTicket {
  ticket: string
  expires_at: string
  websocket_url: string
  /** The server closes the socket then (code 4001); the stream reconnects with a fresh ticket. */
  socket_closes_at: string
}

export interface NotificationStreamOptions {
  /** Which surface this client is, so pop-ups meant for it arrive. Defaults to `web`. */
  surface?: 'web' | 'mobile' | 'console'
  /** Cancels ticket requests. */
  signal?: AbortSignal
  /** Initial reconnect delay in milliseconds. Default 500. */
  reconnectBaseDelayMs?: number
  /** Maximum reconnect delay in milliseconds. Default 30 000. */
  reconnectMaxDelayMs?: number
  /** Injected randomness for deterministic tests. */
  random?: () => number
}

/** A managed live notification connection. */
export interface NotificationStream {
  readonly state: NotificationStreamState
  /** The unread count from the latest frame, or null before the first. */
  readonly unread: number | null
  /** Connect. Resolves on the first `hello`; rejects when the stream cannot be used (signed out, revoked). Repeated calls are safe. */
  start(): Promise<void>
  /** Permanently close and release the socket, timers and listeners. */
  close(): void
  onFrame(listener: (frame: NotificationStreamFrame) => void): () => void
  onStateChange(listener: (state: NotificationStreamState) => void): () => void
}

/** A bell's unread count kept current: the live stream when it is open, polling otherwise. */
export interface LiveUnread {
  readonly count: number
  /** Calls the listener with the current count at once, then on every change. The first subscriber starts it; the last one to leave stops it. */
  subscribe(listener: (count: number) => void): () => void
  /** Re-read the count, e.g. right after marking notifications read. */
  refresh(): Promise<void>
}

export interface LiveUnreadOptions {
  /** Which surface this client is, so pop-ups meant for it arrive. Default `web`. */
  surface?: 'web' | 'mobile' | 'console'
  /** Calls back when the page regains focus or becomes visible. Default: window focus and document visibility in a browser; nothing elsewhere. */
  onResume?: (listener: () => void) => () => void
}

// ── Notification preferences (Settings → Notifications) ──

/** A way to reach someone. */
export type NotificationChannel = 'in_app' | 'email' | 'push' | 'whatsapp' | 'telegram' | 'sms'

/** Pop-up kinds a person may mute. Security and approval pop-ups can't be muted. */
export type MutableFlashKind = 'announcement' | 'account_action'

/** Quiet hours: `start` and `end` are 24-hour `HH:MM`; an end before the start is an overnight window. */
export interface QuietHours {
  enabled: boolean
  start: string
  end: string
  /** IANA time zone, e.g. `Africa/Nairobi`. */
  timeZone: string
  /**
   * The days the window applies to, named by the day it starts on (a Saturday 21:00 to 07:00 window runs into Sunday
   * morning). Absent or empty: every day. `Weekends` is `['sat', 'sun']`.
   */
  days?: QuietDay[]
}

export type QuietDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

/** Outside channels that have a master switch. */
export type NotificationSwitchChannel = Exclude<NotificationChannel, 'in_app'>

export interface NotificationPreferenceCategory {
  id: NotificationCategory
  label: string
  description: string
  kind: 'transactional' | 'marketing' | 'either'
  /** Some events here still arrive by in-app and email when every channel is off: show a lock. */
  required: boolean
  /** Only the channels this category's events use. */
  channels: Array<{ channel: NotificationChannel; enabled: boolean; default: boolean }>
}

/** Everything the notification settings page shows. Every preferences method answers it whole. */
export interface NotificationPreferences {
  categories: NotificationPreferenceCategory[]
  /** Whether each channel can reach the caller right now. */
  channels: Array<{ channel: NotificationChannel; available: boolean }>
  quietHours: QuietHours
  /** The master switch of each outside channel. `false` stops that channel for every event the caller may turn off, whatever the category cells say; the cells are not changed. All `true` until switched. */
  channelEnabled: Record<NotificationSwitchChannel, boolean>
  mutedFlashKinds: MutableFlashKind[]
  /** Channels the caller has opted in to marketing on. */
  marketingConsent: NotificationChannel[]
  /** Text to show next to each marketing opt-in toggle. */
  consentWording: Partial<Record<NotificationChannel, string>>
}

export interface PreferenceCellChange {
  category: NotificationCategory
  channel: NotificationChannel
  /** `null` returns the cell to its default. */
  enabled: boolean | null
}

/** At least one field. */
export interface PreferenceSettingsChange {
  quietHours?: QuietHours
  /** Only the channels named change. */
  channelEnabled?: Partial<Record<NotificationSwitchChannel, boolean>>
  mutedFlashKinds?: MutableFlashKind[]
}

export interface MarketingConsentChange {
  channel: NotificationChannel
  granted: boolean
}

/** Where a pop-up alert is shown. */
export type FlashSurface = 'web' | 'mobile' | 'console'

export interface FlashList {
  /** Pending alerts for the surface, in queue order: security and approvals first, then oldest. */
  data: NotificationStreamItem[]
  /** False while pop-up alerts are switched off; `data` is then empty. */
  enabled: boolean
}

export interface ResolveFlashInput {
  /** One of the alert's `answers` ids. Leave out to dismiss one that needs no answer. */
  answer?: string
  surface: FlashSurface
}

export interface ResolveFlashResult {
  item: NotificationStreamItem
  unread: number
  /** After "No, secure my account": whether the new session was signed out. */
  signed_out?: boolean
  /** Where to go next, e.g. `{ route: '/settings/security?focus=password' }`. */
  next?: { route: string } | null
}
