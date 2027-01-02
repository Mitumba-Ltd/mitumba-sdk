export const CONDITIONS = ['new', 'like_new', 'good', 'fair'] as const
export type Condition = typeof CONDITIONS[number]

/**
 * Who a fashion piece is for. `kids` is a child whose sex is not given. Home textiles have none.
 */
export const AUDIENCES = ['women', 'men', 'unisex', 'girls', 'boys', 'baby', 'kids'] as const
export type Audience = typeof AUDIENCES[number]

/**
 * The tabs of search and discover: who the pieces are for, plus Home and Bales. Women takes `women` and `unisex`, Men takes `men`
 * and `unisex`, Kids takes every child's audience, Home takes the home section, and Bales match no retail piece.
 */
export const AUDIENCE_SEARCH_TABS = ['all', 'women', 'men', 'kids', 'home', 'bales'] as const
export type AudienceTab = typeof AUDIENCE_SEARCH_TABS[number]

/** The words on each tab, in English and Kiswahili. */
export const AUDIENCE_SEARCH_TAB_LABELS: Record<AudienceTab, { en: string; sw: string }> = {
  all: { en: 'All', sw: 'Zote' },
  women: { en: 'Women', sw: 'Wanawake' },
  men: { en: 'Men', sw: 'Wanaume' },
  kids: { en: 'Kids', sw: 'Watoto' },
  home: { en: 'Home', sw: 'Nyumbani' },
  bales: { en: 'Bales', sw: 'Magunia' },
}

/** Active retail pieces per tab, and active bales under `bales`. */
export type AudienceCounts = Record<AudienceTab, number>

export const LISTING_STATUSES = ['draft', 'active', 'sold', 'removed'] as const
export type ListingStatus = typeof LISTING_STATUSES[number]

export interface ListingImage {
  id: string
  listing_id: string
  url: string
  position: number
  created_at: string
}

/** What similar pieces sold for, from `listings.getSoldPrices`. */
export interface SoldPrices {
  category_id: string
  condition: Condition | null
  /** The caller's market: only sales in it count. */
  market_code: string
  currency_code: string
  period_days: number
  /** How many sales stand behind the figures. */
  sample_size: number
  /** 10th percentile of the unit prices, in the unit of a listing's `price`. `null` under 5 sales. */
  low: number | null
  median: number | null
  /** 90th percentile. */
  high: number | null
}

export interface SoldPricesParams {
  /** A category id or slug; the branch below it counts too. */
  category_id: string
  /** Without it every condition counts. */
  condition?: Condition
  /** 1 to 365, default 90. */
  days?: number
}

/** A listing as `listings.getById` returns it: the piece and its photos in display order. */
export interface ListingWithImages extends Listing {
  images: ListingImage[]
  /** Views in the last 7 days. Only when the reader is the seller or on the shop's team that reads stock. */
  views_7d?: number
  /** Saves to a wishlist in the last 7 days. Same readers as `views_7d`. */
  saves_7d?: number
}

/** The photos of a piece after `removeImage` or `reorderImages`, in display order (the first is the cover). */
export interface ListingImageOrder {
  ok: true
  images: Array<{ id: string; position: number; url: string }>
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
  /** Who the piece is for. Null for home textiles. */
  audience?: Audience | null
  /** The size system `size` is in, when the seller chose one. */
  size_system_id?: string | null
  /** Present on `GET /listings/:id`: the "Details" table, one row per attribute, the size first. */
  details?: ListingDetail[]
  /** Present on `GET /listings/:id`: the saved attribute values, in the shape the edit routes take. */
  attributes?: Record<string, AttributeInput>
  /** Present on `GET /listings/:id`. */
  size_system?: SizeSystemSummary | null
  /** Present on `GET /listings/:id`: the options (Colour, Size), in order, with their values. */
  options?: ListingOption[]
  /** Present on `GET /listings/:id`: every variant. A listing with no options has exactly one. */
  variants?: ListingVariant[]
  /** Present on `GET /listings/:id`: the lowest and highest price on sale; null when none is. */
  price_range?: { min: number; max: number } | null
  /** Present on `GET /listings/:id`: measurements, in the order the seller gave them. */
  measurements?: ListingMeasurement[]
  /** A note on wear or marks, or null. */
  flaws?: string | null
  /** The gallery photo (0 to 5) that shows the flaws, or null. */
  flaw_photo_position?: number | null
  /** Present on `GET /listings/:id`: what comes with the piece. */
  includes?: string[]
  /** Present on `GET /listings/:id`: the seller's tags, in the order typed. `[]` when none. */
  tags?: string[]
  /** Present on `GET /listings/:id`: the seller's size chart, or null. */
  size_chart?: SizeChart | null
  created_at: string
  updated_at: string
  // Seller profile (joined)
  sti_score: number
  verification_status: string
  seller_type: 'individual' | 'bale'
  // Images (only present on GET /listings/:id, not in feed)
  images?: ListingImage[]
  /** Present on `GET /listings/feed`: up to 5 colours of the listing's colour option, for its card. */
  swatches?: Array<{ label: string; hex: string | null; image_url: string | null }>
  /** Present on `GET /listings/feed`: how many more colours there are beyond `swatches`. */
  more_swatches?: number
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
  /** The market the piece trades in (its shop's), or null when it could not be found. On every listing read of the listings service. */
  market_code?: string | null
  /**
   * Whether that market takes orders yet (active in the market registry). `false`: show the piece as not orderable here yet
   * and do not offer Add to cart or Buy now; adding it to the cart is refused with `market_not_active` (409). Absent from an
   * older server: treat as orderable, the server still refuses.
   */
  market_orderable?: boolean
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
  /** Its live variants. A piece without options has one, with no values. */
  variants: InventoryVariant[]
  /** The name of `category_id`, e.g. `Dresses`. */
  category_name: string
  /** ISO 8601: when the newest paid order holding this piece was placed, or null if it was never ordered. */
  last_order_at: string | null
  /** The seller's tags, in the order typed. `[]` when none. */
  tags: string[]
  /** Views of the piece in the last 7 days. */
  views_7d: number
  /** Times it was saved to a wishlist in the last 7 days. */
  saves_7d: number
}

/** A live variant as the inventory shows it. Change it with `listings.updateVariants`. */
export interface InventoryVariant {
  id: string
  /** Its value labels, in option order, e.g. `['Black', 'M']`. */
  values: string[]
  /** The values joined, `Black / M`; empty for a piece without options. */
  label: string
  price: number
  stock_quantity: number
  sku: string | null
  status: 'on_sale' | 'not_offered'
}

/** `recent`: last changed first (default). `newest`: last listed first. `name`: title, case-insensitive. */
export type InventorySort = 'recent' | 'newest' | 'price_asc' | 'price_desc' | 'name'

export interface InventoryParams {
  /** One status, or `all` (the default): every status except `removed`. */
  status?: ListingStatus | 'all'
  /** Matches part of the title. */
  q?: string
  page?: number
  /** Default `recent`. */
  sort?: InventorySort
}

export interface InventoryPage {
  data: InventoryItem[]
  /** How many pieces the shop has in each status, whatever the filter. */
  counts: Record<ListingStatus, number>
  page: number
  page_size: number
  has_more: boolean
}

/** One change for many pieces. See `StoresModule.bulkUpdateListings`. */
export interface BulkUpdateListingsInput {
  /** 1 to 50 ids, each once. */
  listing_ids: string[]
  status?: 'active' | 'sold' | 'removed'
  /** Whole currency units, 0 to 10,000,000. */
  price?: number
  /**
   * Change every piece's price by this whole percent, -90 to 100, not 0 (`-10` is ten percent off). Stands alone: not with
   * `price` or `status`. A piece the change would take under the market's lowest live price is skipped (`under_floor`), not clamped.
   */
  percent?: number
  /** With `percent`: round each new price to the nearest multiple of this, halves up. One of the market's steps; default 1. */
  round_to?: number
}

export interface BulkUpdateListingResult {
  id: string
  ok: boolean
  /** The piece's status afterwards, when `ok`. */
  status?: string
  /**
   * Why this piece was refused, when not `ok`: `not_found`, `listing_immutable`, `invalid_input`, `use_variants`,
   * `invalid_transition` or `not_ready`; with `percent` also `unpriced`, `under_floor`, `over_maximum` or `unchanged`.
   */
  error?: string
  /** With `percent`: the price before. */
  old_price?: number
  /** With `percent`: the price after when `ok`; for `under_floor` and `over_maximum`, the price it would have had. */
  new_price?: number
}

export interface BulkUpdateListingsResult {
  /** In the order the ids were sent. */
  results: BulkUpdateListingResult[]
  updated: number
  /** With `percent`: the pieces left alone. */
  skipped?: number
  /** With `percent`: what was applied, echoed, and the market's lowest live price. */
  percent?: number
  round_to?: number
  floor?: number
}

export interface ListingsFeedParams {
  city_id?: string
  category_id?: string
  min_price?: number
  max_price?: number
  condition?: Condition
  /** Only pieces for this audience, or for any of these (a Women tab: `['women', 'unisex']`). */
  audience?: Audience | readonly Audience[]
  /** Only the pieces on this audience tab. Applied together with `audience`; `bales` matches no retail piece. An unknown tab is a 400. */
  for?: AudienceTab
  /** Attribute filters by value slug: `{ brand: 'nike', colour: ['black', 'white'] }`. */
  attributes?: AttributeFilters
  /** `newest` is strictly newest first (by `created_at`), with no ordering by shop trust: the New page. */
  sort?: 'recency' | 'newest' | 'price_asc' | 'price_desc'
  /** Only the pieces of this market (a market code, e.g. from `markets.list`). */
  market?: string
  /** Only pieces listed at or after this moment (an ISO date or time). */
  since?: string
  /** Only pieces listed before this moment (an ISO date or time), so `since` and `until` bound a day. */
  until?: string
  /** Only pieces in this size label, or any of these, matched without regard to case (`['S', 'M']`; at most 12). */
  size?: string | readonly string[]
  page?: number
  page_size?: number
}

/** One brand of the brands index. */
export interface BrandIndexEntry {
  slug: string
  label: string
  /** Pieces of the brand on sale now (in the market, when one was asked for). */
  count: number
}

export interface BrandIndex {
  data: BrandIndexEntry[]
  /** The index letters that have a brand in the market (`#` for a name that starts with anything else), whichever letter is open. */
  letters: string[]
  total: number
}

export interface BrandIndexParams {
  market?: string
  /** One letter `A` to `Z`, or `#` for the rest. */
  letter?: string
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
  /**
   * Who a fashion piece is for. Default: `women` under Dresses, `kids` under Kids, otherwise
   * `unisex`. Sending one for a home textile is `400 audience_not_applicable`.
   */
  audience?: Audience
  /**
   * The category's attributes by key (`getCategoryAttributes`). A value matching no list value is kept
   * as typed, except colour: map a custom name with `{ value: 'maroon', label: 'Wine red' }`.
   * A live piece needs every `required` one (`422 not_ready`).
   *
   * A brand or model the seller types because it is not in the list goes as the text itself:
   * `{ brand: 'Kiatu Bora', model: 'Flex 2' }`. The server first looks for a list value by slug, label or alias (so "naiki" finds
   * Nike), and keeps the text as written when it finds none; a typed brand counts as the brand a required brand asks for. A model
   * is matched only among the models of a brand picked from the list, and kept as typed otherwise. A typed value is not
   * filterable until an operator adds it to the list, which files every earlier piece under it. Reading the listing back
   * (`attributes`) returns the typed text in the same shape.
   */
  attributes?: Record<string, AttributeInput>
  /** A size system the category offers for the audience; `size` must then be one of its values. */
  size_system_id?: string | null
  /** Units for sale, 1 to 999. Default 1. */
  stock_quantity?: number
  vazi_eligible?: boolean
  /** Default: the category's usual size. */
  package_size?: PackageSize
  /** Up to 8, e.g. `{ label: 'Pit to pit', value: 56, unit: 'cm' }`. An empty list clears them. */
  measurements?: ListingMeasurement[] | null
  /** A note on wear or marks, up to 300 characters. An empty string clears it. */
  flaws?: string | null
  /** The gallery photo (0 to 5) that shows the flaws. */
  flaw_photo_position?: number | null
  /** Up to 10 things that come with the piece, e.g. `Original box`. An empty list clears them. */
  includes?: string[] | null
  /** Up to 10 tags (`normalizeListingTags` applies the rules): trimmed, lower-case, 30 characters each. On an edit they replace the piece's tags and `[]` clears them. */
  tags?: string[]
  /** A size chart (`listings.getSizeChartTemplate` gives one to start from). `null` clears it. */
  size_chart?: SizeChart | null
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
  /** Who a fashion piece is for. Moving a piece to a home textile category clears it. */
  audience?: Audience
  /** Only the attributes sent change; `null` removes one. */
  attributes?: Record<string, AttributeInput | null>
  size_system_id?: string | null
  /** Refused with `409 use_variants` while the piece has more than one variant. */
  stock_quantity?: number
  vazi_eligible?: boolean
  package_size?: PackageSize
  /** Up to 8, e.g. `{ label: 'Pit to pit', value: 56, unit: 'cm' }`. An empty list clears them. */
  measurements?: ListingMeasurement[] | null
  /** A note on wear or marks, up to 300 characters. An empty string clears it. */
  flaws?: string | null
  /** The gallery photo (0 to 5) that shows the flaws. */
  flaw_photo_position?: number | null
  /** Up to 10 things that come with the piece, e.g. `Original box`. An empty list clears them. */
  includes?: string[] | null
  /** Up to 10 tags (`normalizeListingTags` applies the rules): trimmed, lower-case, 30 characters each. On an edit they replace the piece's tags and `[]` clears them. */
  tags?: string[]
  /** A size chart. `null` clears it. */
  size_chart?: SizeChart | null
  /**
   * The `updated_at` of the copy this edit was made from, for edits queued offline (the same as an
   * `If-Match` header). If the listing changed since, nothing is applied and the answer is `409 listing_changed`.
   */
  base_updated_at?: string
}

/** The body of `409 listing_changed`: the edit was made from an older copy; `server_copy` is the current one. */
export interface StaleListingEditBody {
  error: 'listing_changed'
  message: string
  server_copy: Listing
}

/** Where a piece's package size came from: the seller, or its category's default. */
export type PackageSource = 'seller' | 'category_default'

/** Which part of the catalogue a category belongs to. */
export type CategorySection = 'fashion' | 'home'

/** One of the home page categories, as `getCategories()` returns them. */
export interface Category {
  id: string
  name: string
  slug: string
  /** `fashion` or `home` (home textiles). Treat a missing value as `fashion`. */
  section?: CategorySection
  /** Listings in this category must be `new`; creating or editing one as used is `409 new_only_category`. */
  new_only?: boolean
}

/** How an attribute takes values. */
export type AttributeType = 'single' | 'multi' | 'text' | 'number'
/** How strongly a category asks for an attribute. `required` blocks going live. */
export type AttributeRequirement = 'required' | 'recommended' | 'optional'

/** One value of a list attribute. A colour has a hex code; a model names its brand's value id. */
export interface AttributeValueOption {
  id: string
  slug: string
  label: string
  hex: string | null
  parent_value_id: string | null
}

/** An attribute as a category asks for it. */
export interface CategoryAttribute {
  key: string
  label: string
  type: AttributeType
  /** For a number, e.g. `cm` or `m`. */
  unit: string | null
  /** Buyers can filter by it. */
  filterable: boolean
  /** It can become a variant option (Colour). */
  can_be_option: boolean
  /** Model depends on Brand: offer only the chosen brand's models. */
  depends_on: string | null
  requirement: AttributeRequirement
  /** Why a recommended attribute is asked for, to show the seller. */
  reason: string | null
  values: AttributeValueOption[]
}

export interface SizeSystemSummary {
  id: string
  /** "Shoe size (EU)". */
  label: string
  /** "EU". */
  short_label: string
}

export interface SizeSystem extends SizeSystemSummary {
  /** Who it is offered for; null for everyone. */
  audiences: Audience[] | null
  values: string[]
}

/** What a category asks for when listing. */
export interface CategoryAttributes {
  category_id: string
  attributes: CategoryAttribute[]
  size_systems: SizeSystem[]
}

/** One value as sent: a list value (slug, label or common spelling) or typed text, a number, or a custom colour name mapped to the palette. */
export type AttributeInputValue = string | number | { value: string; label?: string }
export type AttributeInput = AttributeInputValue | AttributeInputValue[]

/** One row of a listing's "Details" table. */
export interface ListingDetail {
  key: string
  label: string
  value: string
}

/** Attribute filters by value slug. */
export type AttributeFilters = Record<string, string | readonly string[]>

/** One of a listing's options, with its values. */
export interface ListingOption {
  id: string
  /** 1 to 3. */
  position: number
  label: string
  /** The category attribute it is (`colour`, `size`), or null for a custom option. */
  attribute_id: string | null
  size_system_id: string | null
  values: Array<{
    id: string
    label: string
    /** The list value it is, e.g. `colour:black`. */
    value_id: string | null
    hex: string | null
    /** The seller picks, e.g. the colour. */
    sellers_choice: boolean
    /** The value's own photo (first option only). */
    image_url: string | null
  }>
}

/** One combination of option values, with its own price and stock. */
export interface ListingVariant {
  id: string
  /** Option value ids, in option order. */
  values: string[]
  price: number
  /** Units free to buy now. */
  available: number
  min_order: number
  /** `not_offered`: the seller does not sell this combination. */
  status: 'on_sale' | 'not_offered'
  package_size: string | null
  /** The shop's own code. Only for the shop's team. */
  sku?: string | null
}

/**
 * A size chart: measurements by size. Each row has one value per column; a value may be `null`
 * when not measured. Up to 6 columns and 30 rows, each size once.
 */
/** Who a size guide table is for. */
export type SizeGuideAudience = 'women' | 'men' | 'kids'

/** Typical body measurements by size of one size system, in cm (`values` in `columns` order; null where a size has none). */
export interface SizeGuideMeasurements {
  id: string
  audience: SizeGuideAudience
  title: string
  system_id: string
  columns: string[]
  rows: Array<{ size: string; values: Array<number | null> }>
}

/** The same sizes in several size systems: one label per system in `system_ids` order, and the body measure (cm) it fits. */
export interface SizeGuideConversion {
  id: string
  audience: SizeGuideAudience
  title: string
  system_ids: string[]
  measure: string
  rows: Array<{ labels: string[]; measure_cm: number }>
}

/** The public size guide (`listings.getSizeGuide`). */
export interface SizeGuide {
  unit: 'cm'
  measurements: SizeGuideMeasurements[]
  conversions: SizeGuideConversion[]
}

export interface SizeChart {
  /** The size system it is for, or null for the seller's own sizes. */
  system_id?: string | null
  unit: 'cm' | 'in'
  /** Up to 24 characters each, e.g. `Chest`. */
  columns: string[]
  rows: Array<{ size: string; values: Array<number | null> }>
}

/** One measurement of a piece. */
export interface ListingMeasurement {
  /** Up to 30 characters, e.g. `Pit to pit`. */
  label: string
  /** Greater than 0, up to 1000. */
  value: number
  unit: 'cm' | 'in'
}

/** One option to set with `listings.setVariants`. */
export interface ListingOptionInput {
  /** 1 to 40 characters, unique within the listing. */
  label: string
  /** The category attribute it is (`colour`), whose list values its values must be. */
  attribute_id?: string | null
  /** For a size option: the size system its values must be in. */
  size_system_id?: string | null
  /** 1 to 30, with unique labels. */
  values: Array<{
    label: string
    /** The list value it is, e.g. `colour:black`. */
    value_id?: string | null
    /** `#RRGGBB`, upper case. */
    hex?: string | null
    /** "Seller's choice": the seller picks. First option only, one value at most. */
    sellers_choice?: boolean
  }>
}

/** One variant to set with `listings.setVariants`. */
export interface ListingVariantInput {
  /** One value label per option, in option order. Empty for a listing without options. */
  values: string[]
  /** Whole currency units, 0 to 10,000,000. A live piece needs at least KES 50 on each variant on sale. */
  price: number
  /** 0 to 9999. */
  stock_quantity: number
  /** 1 to 999. Default 1. */
  min_order?: number
  /** The shop's own code, up to 40 characters. */
  sku?: string | null
  package_size?: PackageSize | null
  /** Default `on_sale`. */
  status?: 'on_sale' | 'not_offered'
}

/**
 * A listing's options and variants as a whole: up to 3 options and 1 to 100 variants, one per
 * combination, each combination at most once. What still exists keeps its id when saved again: an
 * option with the same label at the same position, a value with the same label, a variant with the
 * same combination. Variants left out are archived.
 */
export interface SetVariantsInput {
  options: ListingOptionInput[]
  variants: ListingVariantInput[]
}

/** Changes to some of a listing's variants, by id, in one save. */
export interface UpdateVariantsInput {
  variants: Array<{
    id: string
    price?: number
    stock_quantity?: number
    min_order?: number
    sku?: string | null
    status?: 'on_sale' | 'not_offered'
  }>
}

/** A listing's options and variants after a change, as the shop's team sees them. */
export interface ListingVariants {
  options: ListingOption[]
  variants: ListingVariant[]
  price_range: { min: number; max: number } | null
}

/** A node above another, root first. */
export interface CategoryCrumb {
  id: string
  name: string
  slug: string
}

/**
 * One node of the category tree. `path` lists ids root first with a trailing slash
 * (`/fashion/shoes/sneakers/`).
 */
export interface CategoryNodeSummary {
  id: string
  name: string
  slug: string
  section: CategorySection
  /** True when this node or one above it takes new items only. */
  new_only: boolean
  parent_id: string | null
  path: string
  /** 1 for Fashion and Home, 2 for the home page categories, up to 4. */
  depth: number
  position: number
  status: 'active' | 'retired'
  /** The node's picture, else a photo from its branch, else its parent's. Null when none exists. */
  image_url: string | null
  /** Active pieces in the branch. The Kids node also counts every piece for a child. */
  listing_count: number
  /** The same count by audience. Only audiences with pieces appear. */
  audience_counts: Partial<Record<Audience, number>>
  /**
   * The package size a piece of this category usually has: the node's own default, else its nearest ancestor's,
   * else `small`. The size a listing gets when its seller sets none, so a form can preselect it. Absent in an answer
   * served from cache before it existed.
   */
  default_package_size?: PackageSize
  /** How many subcategories sit directly under this node (0 for a leaf), for "12 subcategories" in a picker. Absent from a server that predates it. */
  subcategory_count?: number
}

/** A category a shop listed in lately, as the picker's "Recent" row shows it, with when and how much the shop used it. */
export interface RecentCategory {
  category_id: string
  name: string
  slug: string
  /** Ids root first with a trailing slash (`/fashion/shoes/sneakers/`). */
  path: string
  /** The node's picture, else its branch's. Null when none exists. */
  image_url: string | null
  /** The nodes above it, root first. */
  breadcrumbs: CategoryCrumb[]
  /** When the shop last listed a piece in it (ISO 8601). */
  last_used_at: string
  /** The shop's pieces in it, of any status but removed. */
  listing_count: number
}

export interface CategoryTreeNode extends CategoryNodeSummary {
  children: CategoryTreeNode[]
}

/** The sections of the marketplace categories menu, in order. */
export const CATEGORY_MENU_SECTION_IDS = ['clothing', 'shoes-and-bags', 'home', 'bulk'] as const
export type CategoryMenuSectionId = typeof CATEGORY_MENU_SECTION_IDS[number]

/** The section names in English and Kiswahili. */
export const CATEGORY_MENU_SECTION_LABELS: Record<CategoryMenuSectionId, { en: string; sw: string }> = {
  clothing: { en: 'Clothing', sw: 'Nguo' },
  'shoes-and-bags': { en: 'Shoes and bags', sw: 'Viatu na mikoba' },
  home: { en: 'For the home', sw: 'Kwa nyumba' },
  bulk: { en: 'Buy in bulk', sw: 'Nunua kwa jumla' },
}

/** The short second line of each section in the drawer, in English and Kiswahili. */
export const CATEGORY_MENU_SECTION_DESCRIPTIONS: Record<CategoryMenuSectionId, { en: string; sw: string }> = {
  clothing: { en: 'Dresses, tops, trousers, coats and kids', sw: 'Nguo za kike, za kiume na za watoto' },
  'shoes-and-bags': { en: 'Sneakers, heels, handbags and accessories', sw: 'Viatu, mikoba na vifaa vya mapambo' },
  home: { en: 'Curtains, bedding, towels, rugs and fabric', sw: 'Mapazia, mashuka, taulo, mazulia na vitambaa' },
  bulk: { en: 'Bales and wholesale shops', sw: 'Magunia na maduka ya jumla' },
}

/** An entry that is a category node (link it to `/category/<slug>`) or a wholesale page the app routes itself. */
export type CategoryMenuItem =
  | { kind: 'category'; id: string; slug: string; name: string; image_url: string | null; listing_count: number; description: { en: string; sw: string } | null }
  | { kind: 'bales' | 'wholesale_shops'; id: 'bales' | 'wholesale_shops'; name: string; name_sw: string; description: { en: string; sw: string } }

export interface CategoryMenuSection {
  id: CategoryMenuSectionId
  label: { en: string; sw: string }
  /** The short second line under the section name. */
  description: { en: string; sw: string }
  items: CategoryMenuItem[]
}

/** A subcategory with a picture, for the photo cards at the end of the menu. At most two. */
export interface CategoryMenuFeatured {
  id: string
  slug: string
  name: string
  image_url: string
  listing_count: number
}

export interface CategoryMenu {
  sections: CategoryMenuSection[]
  featured: CategoryMenuFeatured[]
}

/** A category page: the node, the nodes above it, and its children without their own children. */
export interface CategoryPage extends CategoryNodeSummary {
  has_children: boolean
  breadcrumbs: CategoryCrumb[]
  children: Array<CategoryNodeSummary & { has_children: boolean }>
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

// -- Category suggestions (a shop asks for a category the tree lacks) --

export type CategorySuggestionStatus = 'pending' | 'added' | 'existing' | 'declined'

export interface CategorySuggestion {
  id: string
  store_id: string
  name: string
  parent_id: string | null
  parent_name: string | null
  note: string | null
  listing_id: string | null
  status: CategorySuggestionStatus
  /** The category the shop should use, once decided `added` or `existing`. */
  category_id: string | null
  category_name: string | null
  decision_note: string | null
  created_at: string
  decided_at: string | null
}

export interface SuggestCategoryInput {
  store_id: string
  /** 2 to 60 characters, trimmed. */
  name: string
  parent_id?: string | null
  /** Up to 280 characters. */
  note?: string | null
  /** A listing of the shop that wants the category. */
  listing_id?: string | null
}

// ── Recently viewed ──────────────────────────────────────────────────────────────────────────────

/**
 * Where a buyer's recently viewed row lives, set by the platform: `server` (kept 7 days, on every device) or `device` (the server
 * stores nothing; keep the row on this device).
 */
export type RecentlyViewedMode = 'server' | 'device'

/** A piece in the recently viewed row. */
export interface RecentlyViewedItem {
  id: string
  title: string
  price: number
  condition: Condition
  size: string | null
  store_id: string | null
  seller_id: string
  image_url: string | null
  media: string[]
  market_code: string | null
  market_orderable: boolean
  /** The last time the buyer opened it. */
  viewed_at: string
}

export interface RecentlyViewedList {
  /** Newest first, at most 20, the last `retention_days` days, pieces still on sale. Always empty in `device` mode. */
  data: RecentlyViewedItem[]
  mode: RecentlyViewedMode
  retention_days: number
}

export interface RecordViewResult {
  ok: true
  /** False in `device` mode, and for a missing or unpublished piece or the buyer's own piece. */
  stored: boolean
  mode: RecentlyViewedMode
}

// ── Deals: pieces whose price fell ──────────────────────────────────────────────────────────────

export interface DealsParams {
  /** The market of the piece's shop, two letters. */
  market?: string
  /** A category id or slug: its whole branch. */
  category_id?: string
  /** The smallest drop to list, in whole percent (1 to 90). Default 5. */
  min_drop?: number
  page?: number
  /** At most 50. Default 24. */
  page_size?: number
}

/** A piece whose price fell in the deals window. */
export interface Deal {
  id: string
  title: string
  price: number
  condition: Condition
  size: string | null
  store_id: string | null
  seller_id: string
  image_url: string | null
  media: string[]
  market_code: string | null
  market_orderable: boolean
  /** The highest price it had before a drop in the window. */
  was_price: number
  /** Whole percent `price` is below `was_price`. */
  drop_percent: number
  /** When the latest drop happened. */
  dropped_at: string
}

export interface DealsPage {
  /** Biggest drop first. */
  data: Deal[]
  total: number
  page: number
  page_size: number
  has_more: boolean
  /** How many days back a drop counts (14). */
  window_days: number
}

/** Whether a listing is on sale: `available`, `sold`, or `unavailable` (unknown, a draft, removed, or not shown publicly). */
export type ListingSaleState = 'available' | 'sold' | 'unavailable'

/** The states of the listings asked about, in the order asked, without repeats. */
export interface ListingStatusList {
  data: Array<{ id: string; state: ListingSaleState }>
}
