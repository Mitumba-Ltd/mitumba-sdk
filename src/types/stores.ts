import type { Listing } from './listings'

export type SubscriptionTier = 'free' | 'pro' | 'premium'

/** How fast a shop usually answers: the median time to its first answer in a buyer conversation, over the last 30 days. */
export const REPLY_TIME_BUCKETS = ['within_15_minutes', 'within_hour', 'within_few_hours', 'within_day', 'over_a_day'] as const
export type ReplyTimeBucket = typeof REPLY_TIME_BUCKETS[number]

/** The words for each reply time bucket, in English and Kiswahili. */
export const REPLY_TIME_LABELS: Record<ReplyTimeBucket, { en: string; sw: string }> = {
  within_15_minutes: { en: 'Replies within 15 minutes', sw: 'Hujibu ndani ya dakika 15' },
  within_hour: { en: 'Replies within an hour', sw: 'Hujibu ndani ya saa moja' },
  within_few_hours: { en: 'Replies within a few hours', sw: 'Hujibu ndani ya masaa machache' },
  within_day: { en: 'Replies within a day', sw: 'Hujibu ndani ya siku moja' },
  over_a_day: { en: 'Replies in over a day', sw: 'Hujibu baada ya zaidi ya siku moja' },
}

/** A shop's rating: the mean of its published reviews, to one decimal (1 to 5), and how many reviews it is from. */
export interface StoreRating {
  average: number
  count: number
}

/** A shop's reply time, bucketed for display. */
export interface StoreReplyTime {
  bucket: ReplyTimeBucket
  label: { en: string; sw: string }
}

/** What a shop card shows about a shop's service. Each is `null` when there is too little data; absent from an older server. */
export interface StoreServiceFigures {
  /** Null below the minimum number of published reviews. */
  rating?: StoreRating | null
  /** Null below the minimum number of answered conversations in the last 30 days. */
  reply_time?: StoreReplyTime | null
}

export interface Store extends StoreServiceFigures {
  id: string
  owner_id: string
  seller_id: string
  name: string
  slug: string
  tagline: string | null
  description: string | null
  category: string | null
  logo_url: string | null
  banner_url: string | null
  city: string | null
  city_id: string | null
  /** The market the shop trades in (a code from `markets.list`). Fixed when the shop opens. */
  market_code: string
  subscription_tier: SubscriptionTier
  is_verified: number
  created_at: string
  updated_at: string
  // Joined/computed fields (present on getBySlug)
  sti_score?: number
  follower_count?: number
  /** On getBySlug: the shop's active pieces, for the shop header. */
  listing_count?: number
  is_following?: boolean
  /** On getBySlug for a follower: the alerts they take from the shop; null for anyone else. Opening the shop resets its new-pieces count. */
  follow_settings?: FollowSettings | null
  /** Whether the shop's market takes orders yet (active in the market registry), on getBySlug. */
  market_orderable?: boolean
  /** Whether the shop takes new orders now. False while it is away or paused (on getBySlug). */
  accepting_orders?: boolean
  /** When an away shop takes orders again, or null. */
  away_until?: string | null
  /** When a shop paused after cancellations takes orders again, or null. */
  paused_until?: string | null
  /** The shop's terms for buyers (on getBySlug), or null when it has set none. */
  policies?: StorePolicies | null
}

/** A shop's terms as buyers see them: delivery, returns and availability. */
export interface StorePolicies {
  /** Usual delivery time in days. */
  delivery_days_min: number | null
  delivery_days_max: number | null
  /** Regions the shop delivers to, and bus companies it sends with. */
  shipping_counties: string[]
  bus_partners: string[]
  /** Takes back a piece that is not as listed, within refund_window_days. */
  accept_returns: boolean
  refund_window_days: number
  accept_exchanges: boolean
  /** Who pays postage to send a return back. */
  return_shipping_by: 'buyer' | 'seller'
  /** Usual reply time to messages. */
  response_time_hours: number
  operating_days: 'everyday' | 'weekdays' | 'custom'
  /** For custom: Mon to Sun. */
  custom_days: string[]
}

/** A shop's away state, as its team sees it. */
export interface StoreAway {
  accepting_orders: boolean
  /** The return date while away, or null. */
  away_until: string | null
  /** When it went away, or null. */
  away_since: string | null
  /** When a pause after cancellations ends, or null. A pause is set by the system, not the team. */
  paused_until: string | null
  /** Orders that still need the shop. Going away needs none. */
  open_orders: number
}

export interface FollowedStore extends StoreServiceFigures {
  id: string
  name: string
  slug: string
  logo_url: string | null
  banner_url: string | null
  category: string | null
  is_verified: boolean
  sti_score: number | null
  city_name: string | null
  follower_count: number
  listing_count: number
  followed_at: string
  is_following: true
  /** Pieces on sale the shop listed since the follower last opened it or the Following page (since they followed, before that). */
  new_count?: number
  /** The alerts the follower takes from the shop. */
  follow_settings?: FollowSettings
}

/** Which alerts a follower takes from one shop. All are on when they follow. */
export interface FollowSettings {
  new_pieces: boolean
  price_drops: boolean
  shop_news: boolean
}

export interface CreateStoreInput {
  name: string
  slug: string
  category?: string
  description?: string
  tagline?: string
  city_id?: string
  logo_url?: string
  banner_url?: string
  business_id?: string
}

export interface UpdateStoreInput {
  name?: string
  tagline?: string
  description?: string
  category?: string
  logo_url?: string
  banner_url?: string
  city_id?: string
}

export interface StoreStats {
  listings: number
  orders: number
  revenue: number
  followers: number
}

export interface StoreSettings {
  id: string
  store_id: string
  shipping_type: 'flat' | 'per_item' | 'free'
  flat_rate: number
  shipping_counties: string[]
  bus_partners: string[]
  delivery_days_min: number
  delivery_days_max: number
  /** @deprecated Read only and no longer used for payouts. Use `stores.getPayoutDestinations`. Updates ignore it. */
  payout_method: 'mpesa' | 'bank'
  /** @deprecated Read only and no longer used for payouts. Use `stores.getPayoutDestinations`. Updates ignore it. */
  payout_mpesa_number: string | null
  /** @deprecated Read only and no longer used for payouts. Use `stores.getPayoutDestinations`. Updates ignore it. */
  payout_bank_name: string | null
  /** @deprecated Read only and no longer used for payouts. Use `stores.getPayoutDestinations`. Updates ignore it. */
  payout_account_number: string | null
  payout_frequency: 'instant' | 'daily' | 'weekly'
  accept_returns: boolean
  refund_window_days: number
  accept_exchanges: boolean
  return_shipping_by: 'buyer' | 'seller'
  vacation_mode: boolean
  response_time_hours: number
  operating_days: 'everyday' | 'weekdays' | 'custom'
  custom_days: string[]
  phone_verified: boolean
  /**
   * A URL, or a private document id. Read-only here: set it with `stores.submitVerification`;
   * `updateSettings` ignores it.
   */
  id_document_url: string | null
  id_verified: boolean
  kra_pin: string | null
  created_at: string
  updated_at: string
}

/**
 * A shop's performance for a period. Series have one entry per bucket, oldest first, with zeros for
 * empty buckets: 14 days (`YYYY-MM-DD`), 8 weeks (`YYYY-MM-DD` of each Monday) or 6 months
 * (`YYYY-MM`), in Africa/Nairobi time.
 *
 * Money is the shop's proceeds in whole units of its currency: what it is paid for an order after
 * commission, never the buyer's delivery fee. An order counts once it was paid.
 */
export interface StoreAnalytics {
  /** Proceeds per bucket, dated when the order was delivered, and how many orders they came from. */
  revenue: { date: string; revenue: number; orders: number }[]
  /** Paid orders placed per bucket, by where they stand now. */
  orders_breakdown: { date: string; completed: number; pending: number; cancelled: number }[]
  /** Shop and piece views per bucket. */
  views: { date: string; count: number }[]
  /** Views by source (`search`, `vazi`, `direct`, ...), most first. */
  traffic_sources: { source: string; count: number }[]
  /** Up to 5 pieces, by proceeds and then views. */
  top_listings: { listing_id: string; title: string; views: number; revenue: number }[]
  /** Paid orders by the buyer's county (the city for older orders), most first. */
  geography: { city: string; orders: number }[]
  /** The owner's trust score at the end of each bucket in which it changed. */
  sti_trend: { date: string; score: number }[]
  /** `conversion` is paid orders per view, 0 to 1, or null when there were no views. */
  totals: { views: number; orders: number; revenue: number; followers: number; conversion: number | null }
}

// ── Seller identity verification ──

export const SELLER_VERIFICATION_STATUSES = ['unverified', 'pending', 'verified', 'rejected'] as const
export type SellerVerificationStatus = typeof SELLER_VERIFICATION_STATUSES[number]

/** Where the shop owner's identity verification stands. */
export interface SellerVerification {
  status: SellerVerificationStatus
  submitted_at: string | null
  decided_at: string | null
  /** The reason given for a rejection. */
  note: string | null
  /** The submitted private document, read with `documents.get`. */
  document_id: string | null
  /** True when the document on file is a URL rather than a private document. */
  legacy_document: boolean
}

// ── Saved replies ──

/** A canned reply of a shop's inbox. */
export interface SavedReply {
  id: string
  /** 1-40 characters. */
  title: string
  /** 1-1000 characters; may contain placeholders, stored as typed. */
  text: string
  /** 0-based order in the list. */
  position: number
  use_count: number
  created_at: string
  updated_at: string
}

export interface SavedReplyInput {
  title: string
  text: string
}

/** Placeholders a client fills in before sending; the server does not expand them. */
export type SavedReplyPlaceholder = '{first name}' | '{store link}' | '{piece}' | '{order number}'

// ── A shop's items in sections from the category tree ────────────────────────────────────────────

/** The category a section stands for. */
export interface StoreSectionCategory {
  id: string
  slug: string
  name: string
}

/**
 * One section of a shop's items: `new` (pieces listed in the last 7 days; name it in the client, e.g. "New this week") or a
 * category of the platform's tree.
 */
export interface StoreSection {
  /** `new` or a category id. */
  key: string
  /** Null for `new`. */
  category: StoreSectionCategory | null
  /** How many pieces the section holds. */
  total: number
  /** Up to 12 cards, newest first. */
  data: Listing[]
}

export interface StoreSections {
  /** `new` first when there are new pieces, then category sections biggest first, at most 8. Empty sections are left out. */
  sections: StoreSection[]
  /** The shop's pieces on sale. */
  total: number
  /** How many category sections did not fit. */
  more_sections: number
}

/** One section in pages of 24, for "See all". */
export interface StoreSectionPage {
  section: { key: string; category: StoreSectionCategory | null; total: number }
  data: Listing[]
  page: number
  page_size: number
  has_more: boolean
}

/** One shop of the directory (`stores.list`): what a shop card shows. */
export interface ShopDirectoryEntry extends StoreServiceFigures {
  id: string
  name: string
  slug: string
  tagline: string | null
  logo_url: string | null
  is_verified: boolean
  market_code: string
  created_at: string
  city_id: string | null
  city_name: string | null
  /** The shop's trust score (STI), or null when it has none yet. */
  sti_score: number | null
  /** Pieces on sale now. */
  listing_count: number
  follower_count: number
}

/** A city with shops in the market, for the directory's city chips. */
export interface ShopDirectoryCity {
  id: string
  name: string
  /** Shops of the market in that city, before the search and the city choice narrow the list. */
  count: number
}

export interface ShopDirectoryParams {
  /** Only the shops of this market (a market code). */
  market?: string
  /** Shops whose name or slug contains this text, without regard to case. */
  q?: string
  /** Only the shops in this city (a city id from `ShopDirectoryCity`). */
  city?: string
  /** `top_rated` (the default: trust score, then followers) or `newest`. */
  sort?: 'top_rated' | 'newest'
  page?: number
  page_size?: number
}

export interface ShopDirectoryPage {
  data: ShopDirectoryEntry[]
  cities: ShopDirectoryCity[]
  total: number
  page: number
  page_size: number
  has_more: boolean
}
