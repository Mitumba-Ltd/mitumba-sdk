// Shop teams: members, invitations, the shop's audit log, and shop limit requests.

/** A permission a member holds in a shop. */
export type StorePermission =
  | 'store:listings.read'
  | 'store:listings.manage'
  | 'store:orders.read'
  | 'store:orders.fulfil'
  | 'store:orders.cancel'
  | 'store:messages.reply'
  | 'store:reviews.reply'
  | 'store:earnings.read'
  | 'store:payouts.manage'
  | 'store:settings.manage'
  | 'store:members.manage'
  | 'store:analytics.read'
  | 'store:store.close'
  | 'store:audit.read'

/** A member's role in a shop. Each role grants a fixed set of permissions. */
export type StoreRole = 'owner' | 'manager' | 'fulfilment' | 'stock' | 'support' | 'finance'

/** The roles an invitation can offer. */
export type InvitableStoreRole = Exclude<StoreRole, 'owner'>

/** An amount of money in one currency, in that currency's minor units. */
export interface MoneyComing {
  currency: string
  amount_minor: number
}

/**
 * What waits in a shop, from the shop lists. Each figure follows the caller's role in that shop: `null`
 * means the role may not open that section, or the figure does not exist for this kind of shop.
 */
export interface ShopFigures {
  /** Orders whose next step is the shop's (confirm, get ready, hand over, answer a dispute). Needs `store:orders.read`. */
  orders_to_handle: number | null
  /** Threads with something the shop has not read. Needs `store:messages.reply`. Always null for a wholesale store. */
  unread_threads: number | null
  /** Pieces (retail) or bales (wholesale) saved as drafts. Needs `store:listings.read`. */
  drafts: number | null
  /** Payouts waiting to be sent, one entry per currency. Needs `store:earnings.read`. */
  money_coming: MoneyComing[] | null
  /** Quote requests waiting for the store's answer. Wholesale only: null for a retail shop. */
  quotes_to_answer: number | null
  /** An order, an unread thread or a quote request is waiting on the shop. */
  needs_attention: boolean
}

/** Which kind of shop a row is: a retail shop or a wholesale store. */
export type ShopKind = 'retail' | 'wholesale'

/** A shop the caller works in, from `getMyStores`, with the caller's role in it. */
export interface StoreMembershipFields {
  kind: 'retail'
  my_role: StoreRole
  my_permissions: StorePermission[]
  is_owner: boolean
  listing_count: number
  /** What waits in the shop. */
  figures: ShopFigures
  /** The shop's share card against its current facts; null if the shop is closed. */
  share_card: StoreShareCardState | null
}

/**
 * A shop's share card: the 1200 x 630 image shown for a shared shop link. `fingerprint` is the facts
 * the card on file was drawn from (null: no card); `stale` is true when a new card should be drawn
 * from `current_fingerprint`.
 */
export interface StoreShareCardState {
  fingerprint: string | null
  current_fingerprint: string
  stale: boolean
}

/** One row of `stores.getMyShops`: a retail shop or a wholesale store the caller works in. */
export interface MyShop {
  kind: ShopKind
  id: string
  name: string
  slug: string
  logo_url: string | null
  verified: boolean
  /** The market the shop trades in (a code from `markets.list`). */
  market_code: string
  /** The review state of a wholesale store; null for a retail shop. */
  review_status: 'pending' | 'approved' | 'rejected' | null
  my_role: StoreRole
  my_permissions: StorePermission[]
  is_owner: boolean
  /** What waits in the shop. */
  figures: ShopFigures
}

/** A shop an account used to work in or own. */
export interface PastShop {
  kind: ShopKind
  id: string
  name: string
  /** When the account left the team, or when the shop was closed. */
  at: string
}

/**
 * What the account has done with shops, for the page it sees when it has none open. `was_on_team` is true once the
 * account has been on any team (and left or been removed); `last_left` is the most recent team it left; `closed_shops`
 * are the shops it owned that are now closed (a closed shop cannot be reopened).
 */
export interface ShopHistory {
  was_on_team: boolean
  last_left: PastShop | null
  closed_shops: PastShop[]
}

/** An uploaded share card. */
export interface StoreShareCard {
  url: string
  fingerprint: string
}

export interface StoreMember {
  id: string
  name: string
  role: StoreRole
  joined_at: string
  /** The caller's own row. */
  is_you: boolean
  /** Whether the caller may change this member's role or remove them. */
  can_manage: boolean
}

export interface StoreMembers {
  data: StoreMember[]
  /** The roles the caller may give, for the invite and change-role forms. */
  assignable_roles: InvitableStoreRole[]
}

/** An open invitation, as the shop sees it. `address` is masked. */
export interface StoreInvitation {
  id: string
  address: string
  role: InvitableStoreRole
  expires_at: string
  created_at: string
}

export interface StoreInvitationListItem extends StoreInvitation {
  invited_by: string
  can_revoke: boolean
}

export interface InviteToStoreInput {
  /** An email address or a Kenyan phone number. */
  address: string
  role: InvitableStoreRole
}

/** The answer to an invitation. The same whether or not an account uses the address. */
export interface InviteToStoreResult {
  message: string
  invitation: StoreInvitation
}

/** An invitation the caller received. */
export interface ReceivedStoreInvitation {
  id: string
  role: InvitableStoreRole
  permissions: StorePermission[]
  expires_at: string
  created_at: string
  invited_by: string
  /** `kind` is `wholesale` for an invitation to a wholesale store's team. */
  shop: { id: string; name: string; slug: string; logo_url: string | null; kind: 'retail' | 'wholesale' }
}

export interface AcceptStoreInvitationResult {
  ok: true
  store_id: string
  store_kind: 'retail' | 'wholesale'
  role: InvitableStoreRole
  permissions: StorePermission[]
}

export interface StoreAuditEntry {
  id: string
  actor_id: string
  action: string
  target_type: string | null
  target_id: string | null
  summary: string
  created_at: string
  actor: { id: string; name: string; is_you: boolean }
}

export interface StoreAuditPage {
  data: StoreAuditEntry[]
  /** The page number answered; 1 when a `cursor` was sent. */
  page: number
  has_more: boolean
  /**
   * Send it as `cursor` to read the next page; null on the last. Absent from a server that predates cursor paging.
   * A cursor holds its place: an entry written between two requests moves no page.
   */
  next_cursor?: string | null
}

/** What `getAuditLog` takes. All parts are optional and combine. */
export interface StoreAuditParams {
  /** The page of the older numbered paging. Prefer `cursor`: with page numbers an entry written meanwhile shifts every later page. */
  page?: number
  /** `next_cursor` of the page before. `400 invalid_cursor` for a value the log did not give out. */
  cursor?: string
  /** Entries a page, 1 to 50. Default 50. */
  limit?: number
  /** Only the entries made by this member (`StoreAuditEntry.actor_id`). */
  actor_id?: string
  /** Only these kinds of change (`getAuditActions`): one, or several (sent joined by commas). */
  action?: string | string[]
}

/** A kind of change that exists in a shop's audit log, with the words for it. */
export interface StoreAuditAction {
  /** `StoreAuditEntry.action`, e.g. `listing.updated`. */
  action: string
  /** For a filter list, e.g. `Listing changed`. */
  label: string
}

export type StoreLimitRequestStatus = 'pending' | 'approved' | 'rejected'

export interface StoreLimitRequest {
  id: string
  status: StoreLimitRequestStatus
  requested_limit: number
  approved_limit: number | null
  reason: string
  decision_note: string | null
  created_at: string
  decided_at: string | null
}

/** The caller's shop limit, how many shops they own, and their latest request. */
export interface StoreLimitState {
  limit: number
  open_shops: number
  at_limit: boolean
  request: StoreLimitRequest | null
}

export interface RequestStoreLimitInput {
  requested_limit: number
  /** At least 30 characters. */
  reason: string
}

/** A shop limit request in the operators' queue. */
export interface AdminShopLimitRequest {
  id: string
  user_id: string
  current_limit: number
  requested_limit: number
  reason: string
  status: StoreLimitRequestStatus
  approved_limit: number | null
  decision_note: string | null
  decided_by: string | null
  created_at: string
  decided_at: string | null
  account: { id: string; name: string; email: string | null; sti_score: number | null; completed_orders: number }
  shops: Array<{ id: string; name: string; slug: string; created_at: string }>
}

export interface AdminShopLimitRequestsPage {
  data: AdminShopLimitRequest[]
  page: number
  has_more: boolean
}

/** An active member of a shop, as operators see it. */
export interface AdminShopMember {
  id: string
  user_id: string
  role: StoreRole
  joined_at: string
  name: string
  email: string | null
}

/** One entry of a shop's audit log, as operators see it, with the detail recorded for the change. */
export interface AdminShopAuditEntry {
  id: string
  actor_id: string
  actor_name: string
  action: string
  target_type: string | null
  target_id: string | null
  summary: string
  /** What changed, as recorded (for example `{ before, after }`), or null. */
  detail: unknown
  created_at: string
}

/** A shop's active members and one page of its audit log (50 entries, newest first). */
export interface AdminShopTeam {
  members: AdminShopMember[]
  audit: { data: AdminShopAuditEntry[]; page: number; has_more: boolean }
}

export type DecideShopLimitInput =
  | { decision: 'approve'; approved_limit: number; note?: string }
  | { decision: 'reject'; note: string }

export interface DecideShopLimitResult {
  ok: true
  status: 'approved' | 'rejected'
  approved_limit?: number
}

/** One figure of the Overview: this stretch so far, the same stretch before it, and the change between them. */
export interface OverviewFigure {
  value: number
  previous: number
  /** Whole percent, negative for a fall. Null when `previous` is 0. */
  change_percent: number | null
}

/**
 * The Overview of the active shop, from `stores.getOverview`. `sales` and `views` are null when the caller's role may not read
 * them (a fulfilment member has no money on their Home), so no call needs to end in a 403.
 */
export interface ShopOverview {
  kind: ShopKind
  store_id: string
  /** The caller's role in the shop. */
  role: StoreRole
  /** On the shop's team without being its owner. */
  is_team_member: boolean
  /** Whether the role may read earnings (`sales` is then set). */
  can_see_money: boolean
  /** The people on the team: the owner and each active member. */
  team_count: number
  /** The shop's currency. `sales` amounts are whole units of it, as `stores.getStats` revenue is. */
  currency: string
  /** The shop's market time zone: weeks start on Monday and days end at midnight in it. */
  time_zone: string
  /** ISO 8601. The answer may be reused for 15 seconds. */
  as_of: string
  /**
   * What the shop received. Retail: its payouts, as `getStats` counts revenue. Wholesale: completed orders' bales less commission
   * and its VAT, dated when the order was placed. `week` and `month` run from the start of the stretch to now and are set against
   * the same elapsed time of the one before. Null without `store:earnings.read`.
   */
  sales: { week: OverviewFigure; month: OverviewFigure; last_7_days: Array<{ date: string; amount: number }> } | null
  /** Views of the shop's pieces and page (retail) or bales (wholesale). Null without `store:analytics.read`. */
  views: { week: OverviewFigure; month: OverviewFigure; last_7_days: Array<{ date: string; count: number }> } | null
}

/** Who holds an order up: the shop, the courier, the buyer or Mitumba. */
export type SectionHolder = 'shop' | 'courier' | 'buyer' | 'mitumba'

/**
 * What waits in each section of the active shop, from `stores.getSectionCounts`. A figure is null when the
 * caller's role may not open that section, or when it does not exist in that mode.
 */
export interface SectionCounts {
  kind: ShopKind
  store_id: string
  /** Open orders by who holds them up; `to_handle` equals `by_holder.shop`. Needs `store:orders.read`. */
  orders: { to_handle: number; by_holder: Record<SectionHolder, number> } | null
  /** Threads with something unread. Retail only; needs `store:messages.reply`. */
  unread_threads: number | null
  /** Draft pieces (retail) or draft bales (wholesale). Needs `store:listings.read`. */
  drafts: number | null
  /** Open quote requests waiting for the store's answer. Wholesale only. */
  quotes_to_answer: number | null
  /** Parcels the carrier collects today, in the store's market time zone. Wholesale only. */
  collections_today: number | null
  /** When the counts were read (ISO 8601). The answer may be reused for 15 seconds. */
  as_of: string
}

