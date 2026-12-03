export const CONDITIONS = ['new', 'like_new', 'good', 'fair'] as const
export type Condition = typeof CONDITIONS[number]

export const LISTING_STATUSES = ['draft', 'active', 'sold', 'removed'] as const
export type ListingStatus = typeof LISTING_STATUSES[number]

export interface ListingImage {
  id: string
  listing_id: string
  url: string
  position: number
  created_at: string
}

export interface SellerProfile {
  id: string
  sti_score: number
  verification_status: string
  seller_type: 'individual' | 'bale'
}

export interface Listing {
  id: string
  seller_id: string
  title: string
  description: string | null
  category_id: string
  city_id: string
  price: number // KES integer
  condition: Condition
  status: ListingStatus
  photo_verified: boolean
  vazi_eligible: boolean
  size: string | null
  created_at: string
  updated_at: string
  // Seller profile (joined)
  sti_score: number
  verification_status: string
  seller_type: 'individual' | 'bale'
  // Images (only present on GET /listings/:id, not in feed)
  images?: ListingImage[]
  // First image as full CDN URL (present in feeds/store listings)
  image_url?: string | null
  // All image CDN URLs ordered by position (present in feeds)
  media?: string[]
  /** Units for sale. */
  stock_quantity?: number
  /** Present on `GET /listings/:id`. */
  package_size?: PackageSize
  package_source?: PackageSource
  /** Present on `GET /listings/:id`: whether its shop takes orders now, and when it does again. */
  store_accepting_orders?: boolean
  store_away_until?: string | null
  store_paused_until?: string | null
}

/** One piece in a shop's inventory, as its team sees it. */
export interface InventoryItem {
  id: string
  title: string
  price: number
  condition: Condition
  size: string | null
  stock_quantity: number
  status: ListingStatus
  category_id: string
  city_id: string
  created_at: string
  updated_at: string
  package_size: PackageSize
  package_source: PackageSource
  /** The first photo, or null for a piece without one. */
  image_url: string | null
  media: string[]
  photo_count: number
}

export interface InventoryParams {
  /** One status, or `all` (the default): every status except `removed`. */
  status?: ListingStatus | 'all'
  /** Matches part of the title. */
  q?: string
  page?: number
}

export interface InventoryPage {
  data: InventoryItem[]
  /** How many pieces the shop has in each status, whatever the filter. */
  counts: Record<ListingStatus, number>
  page: number
  page_size: number
  has_more: boolean
}

export interface ListingsFeedParams {
  city_id?: string
  category_id?: string
  min_price?: number
  max_price?: number
  condition?: Condition
  sort?: 'recency' | 'price_asc' | 'price_desc'
  page?: number
  page_size?: number
}

/** How big a piece is once packed. Sets the delivery price band. */
export const PACKAGE_SIZES = ['small', 'medium', 'large', 'oversize'] as const
export type PackageSize = typeof PACKAGE_SIZES[number]

interface ListingInputFields {
  store_id: string
  description?: string
  category_id: string
  city_id: string
  condition: Condition
  size?: string
  /** Units for sale, 1 to 999. Default 1. */
  stock_quantity?: number
  vazi_eligible?: boolean
  /** Default: the category's usual size. */
  package_size?: PackageSize
}

/** A piece listed live at once: a title of 3 to 120 characters and a price of at least KES 50. */
export interface PublishedListingInput extends ListingInputFields {
  status?: 'active'
  title: string
  price: number
}

/**
 * A draft, visible only to the shop's team until it is published. It may have a title of 1
 * character and no price yet; category, city and condition are still required.
 */
export interface DraftListingInput extends ListingInputFields {
  status: 'draft'
  title: string
  price?: number
}

export type CreateListingInput = PublishedListingInput | DraftListingInput

/**
 * Fields to change. A draft may hold a short title or a price of 0; a live piece keeps a title of
 * at least 3 characters and a price of at least KES 50.
 */
export interface UpdateListingInput {
  title?: string
  description?: string
  category_id?: string
  city_id?: string
  price?: number
  condition?: Condition
  size?: string
  stock_quantity?: number
  vazi_eligible?: boolean
  package_size?: PackageSize
}

/** Where a piece's package size came from: the seller, or its category's default. */
export type PackageSource = 'seller' | 'category_default'

/** Which part of the catalogue a category belongs to. */
export type CategorySection = 'fashion' | 'home'

export interface Category {
  id: string
  name: string
  slug: string
  /** `fashion` or `home` (home textiles). Treat a missing value as `fashion`. */
  section?: CategorySection
  /** Listings in this category must be `new`; creating or editing one as used is `409 new_only_category`. */
  new_only?: boolean
}

export interface City {
  id: string
  name: string
  delivery_fee: number
}

export interface SellerStorefront {
  seller: SellerProfile
  listings: Listing[]
  total: number
  page: number
  page_size: number
  has_more: boolean
}

export interface PresignImageResponse {
  r2_key: string
  image_id: string
}

export interface SimilarListing {
  id: string
  title: string
  price: number
  condition: string
  category_id: string
  store_id: string | null
  image_keys: string | null
  created_at: string
}
