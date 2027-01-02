import type { AttributeFilters, Audience, AudienceTab, Condition, Listing } from './listings'
import type { StoreRating, StoreReplyTime } from './stores'
import type { BaleLandedPrice } from './wholesale'

export interface SearchParams {
  /**
   * Up to 100 characters, read for categories, brands, models, colours, sizes, conditions, who it is
   * for and prices ("black air force 1 size 42 under 2000"). May be left out with a category,
   * attribute or size filter.
   */
  q?: string
  city_id?: string
  category_id?: string
  min_price?: number
  max_price?: number
  condition?: Condition
  /** Only pieces for this audience, or for any of these. */
  audience?: Audience | readonly Audience[]
  /** Only the pieces on this audience tab. Applied together with `audience`; `bales` matches no retail piece. An unknown tab is a 400. */
  for?: AudienceTab
  /** Attribute filters by value slug: `{ brand: 'nike' }`. */
  attributes?: AttributeFilters
  /** A size: the listing's own, or a variant's on sale. */
  size?: string
  /**
   * Parts of what was understood to leave out, as the chips the buyer removed: `category`, `brand`,
   * `model`, `colour:<slug>` (or `colour` for all), `size`, `condition`, `audience`, `price`.
   */
  ignore?: readonly string[]
  /** Search the words as typed, without correcting them. */
  exact?: boolean
  sort?: 'relevance' | 'recency' | 'price_asc' | 'price_desc' | 'sti'
  page?: number
  page_size?: number
}

/** A colour of a result's first option, for its card. */
export interface SearchSwatch {
  label: string
  hex: string | null
  image_url: string | null
}

export interface SearchResult extends Omit<Listing, 'images'> {
  // Like every listing card, a result says which market its piece is in (`market_code`) and whether that market takes orders yet
  // (`market_orderable`, from the market registry, false when the market is unknown). `false`: do not offer Add to cart or Buy now.
  /** @deprecated No longer returned: results come ranked. */
  rank?: number
  /** Up to 5 colours of the listing's colour option. */
  swatches?: SearchSwatch[]
  /** How many more colours there are beyond `swatches`. */
  more_swatches?: number
  /** With size or colour filters: the cheapest matching variant on sale, its price and photo. */
  match?: { variant_id: string; price: number; image_url: string | null } | null
}

/** A part of the query that was understood, as its filter. */
export interface UnderstoodValue {
  /** The category id, or attribute value id (`brand:nike`), or audience. */
  id: string
  slug: string
  label: string
}

/** What a query was read as. Each part is a filter chip the buyer can remove (see `SearchParams.ignore`). */
export interface SearchUnderstanding {
  category: UnderstoodValue | null
  brand: UnderstoodValue | null
  model: UnderstoodValue | null
  colours: UnderstoodValue[]
  size: { value: string; system: string | null } | null
  conditions: Condition[]
  audience: UnderstoodValue | null
  min_price: number | null
  max_price: number | null
  /** The words searched as text. */
  words: string[]
}

/** Counts for the result set; only choices with results are listed. */
export interface SearchFacets {
  categories: Array<{ id: string; slug: string; name: string; count: number }>
  brands: Array<{ slug: string; label: string; count: number }>
  colours: Array<{ slug: string; label: string; hex: string | null; count: number }>
  sizes: Array<{ value: string; count: number }>
  conditions: Array<{ value: Condition; count: number }>
  price_bands: Array<{ min: number | null; max: number | null; label: string; count: number }>
  /** Results per audience tab within this result set (no `bales`: bales are not retail results). Absent from an older server. */
  for?: Record<Exclude<AudienceTab, 'bales'>, number>
}

/** A search's page, with what was understood, corrected and relaxed. */
export interface SearchResponse {
  data: SearchResult[]
  total: number
  page: number
  page_size: number
  has_more: boolean
  /** Names this search, for `search.click`; null after the first page. */
  search_id: string | null
  understood: SearchUnderstanding
  /** A word was corrected: "Showing results for adidas". Search with `exact` for the original. */
  corrected: { from: string; to: string } | null
  /** Nothing matched everything, so a part was dropped: `dropped` is `price`, `size`, `colour`, `model`, `condition`, `brand` or `words`. */
  relaxed: { dropped: string; message: string } | null
  /** On the first page. */
  facets?: SearchFacets
  /**
   * On a first page that found nothing: up to 10 pieces near it, each found by dropping one part of what was asked (a
   * filter, the category, the words), best fit first. Empty otherwise. Absent from an older server.
   */
  close_matches?: SearchResult[]
  /** On a first page that found nothing: a spelling fix of the words that finds `total` pieces ("Did you mean"), or null. */
  did_you_mean?: { query: string; total: number } | null
  /** On a first page that was relaxed or found fewer than 3: up to 4 collections near the query. */
  collections?: Collection[]
  /**
   * Bales, when the query has bulk words (bale, gunia, jumla, wholesale, bulk, a weight such as
   * 45kg). Show them before the pieces. Null otherwise, or when the placement is off. A query of
   * bulk words alone answers no pieces.
   */
  wholesale?: SearchWholesaleBlock | null
  /**
   * One strip of bales for a retail query that names a category ("ladies tops") and has no bulk
   * words. Show it after the first row of pieces, at most once per session; it never joins the
   * pieces or the basket. Null on other queries, after the first page, when the category has no
   * bale to show, or when the `search_category` placement is off.
   */
  wholesale_strip?: SearchWholesaleStrip | null
}

/** A bale as a bulk search lists it. Open it with `wholesale.getBale`. */
export interface SearchWholesaleHit {
  id: string
  title: string
  category_id: string
  /** The lowest price of a variant on sale, per bale, in whole KES. */
  /** The cheapest price in minor units of `currency`; null for a row the post-deploy sweep has not filled. */
  price_minor: number | null
  currency: string | null
  moq: number
  /** The cheapest variant on sale's weight and price per kg. */
  weight_kg: number | null
  price_per_kg: number | null
  image_url: string | null
  /**
   * The delivered price per kg to the signed-in caller's default address county, on the cheapest
   * variant on sale (the one price_per_kg is taken from). Null when signed out, with no default
   * address or an unknown county, for a pickup-only bale, when no carrier serves the lane, and when
   * the estimate is unavailable. Search never fails because of it.
   */
  landed?: BaleLandedPrice | null
  store: { name: string; verified: boolean }
}

export interface SearchWholesaleBlock {
  reason: 'bulk_words'
  /** The bale categories that restock what was asked for; empty when the query named none. */
  category_ids: string[]
  /** Up to 8, newest first. */
  data: SearchWholesaleHit[]
}

/** The strip of bales a category search carries: the same bale cards as `SearchResponse.wholesale`. */
export interface SearchWholesaleStrip {
  /** The retail category the query was understood as (`SearchResponse.understood.category.id`). */
  category_id: string
  /** Up to 8, ranked by fit to the category, then trust, freshness and availability. */
  bales: SearchWholesaleHit[]
  placement: 'search_category'
}

/**
 * A suggestion as the buyer types. A `collection` opens the collection by `slug` rather than searching; a `shop` opens the
 * shop by `slug`.
 */
export interface SearchSuggestion {
  kind: 'collection' | 'category' | 'brand' | 'model' | 'query' | 'shop'
  label: string
  slug: string | null
  /** What to search when it is picked. */
  query: string
  /** A `category`: the pieces a search of its branch finds now. A `shop`: its pieces on sale. */
  listing_count?: number
  /** A `shop`: its city's name, or null. */
  city?: string | null
  /** A `shop`: its logo, or null. */
  logo_url?: string | null
  /** A `shop`: its rating, null below the minimum number of reviews. Absent from an older server. */
  rating?: StoreRating | null
  /** A `shop`: how fast it replies, null below the minimum number of answered conversations. Absent from an older server. */
  reply_time?: StoreReplyTime | null
}

/** A saved search with its own page. */
export interface Collection {
  slug: string
  name: string
  description: string | null
  /** On a collection page, its first result's photo when it has none of its own. */
  image_url: string | null
  category_id: string | null
  featured: boolean
  /** In `search.collections`: the pieces its page shows now (kept up to five minutes). Absent from an older server. */
  listing_count?: number
}

/** What a collection's results are filtered by. Every key is optional. */
export interface CollectionFilters {
  /** Value slugs by attribute: `{ brand: ['nike'], model: ['nike-air-force-1'] }`. */
  attributes?: Partial<Record<'brand' | 'model' | 'colour' | 'material' | 'pattern' | 'occasion' | 'sleeve_length' | 'fit' | 'heel_height' | 'closure', string[]>>
  audiences?: Audience[]
  conditions?: Condition[]
  min_price?: number
  max_price?: number
  size?: string
  /** Words searched as text. */
  q?: string
}

/** A filter of a collection, as a chip the buyer can remove: pass `part` in `ignore`. */
export interface CollectionChip {
  part: string
  label: string
}

export interface CollectionPageParams {
  /** Chips the buyer removed: `category`, an attribute key (`brand`), `colour:<slug>` or `colour`, `size`, `audience`, `condition`, `price`, `words`. */
  ignore?: readonly string[]
  sort?: SearchParams['sort']
  page?: number
  page_size?: number
}

/** A collection and one page of its live results. */
export interface CollectionPage {
  collection: Collection
  chips: CollectionChip[]
  data: SearchResult[]
  total: number
  page: number
  page_size: number
  has_more: boolean
  /** On the first page. */
  facets?: SearchFacets
}

export interface TrendingTerm {
  term: string
  count: number
}

export interface SearchHistoryItem {
  id: string
  query: string
  result_count: number
  first_listing_id: string | null
  first_image: string | null
  created_at: string
}

export interface SaveSearchInput {
  query: string
  result_count: number
  first_listing_id?: string
}

// ── Saved searches ───────────────────────────────────────────────────────────────────────────────

/** The filters a saved search keeps, as the API returns them (`attributes` as `brand:nike,colour:black`, `audience` as a comma list). */
export interface SavedSearchFilters {
  category_id?: string
  city_id?: string
  min_price?: number
  max_price?: number
  condition?: Condition
  attributes?: string
  audience?: string
  size?: string
  sort?: 'relevance' | 'recency' | 'price_asc' | 'price_desc' | 'sti'
}

/** A buyer's saved search. */
export interface SavedSearch {
  id: string
  /** The market code the search was saved in. */
  market: string
  query: string
  filters: SavedSearchFilters
  /** Whether new matches are counted (and, once sent, notified). */
  alert_on: boolean
  /** Pieces listed since the buyer last opened the search: 0 with alerts off, at most 99. Refreshed daily. */
  new_count: number
  last_seen_at: string
  matched_at: string | null
  created_at: string
}

export interface CreateSavedSearchInput {
  /** The market code, e.g. from the registry. */
  market: string
  /** Up to 100 characters. A search needs words or a filter (a sort alone is not a search). */
  query?: string
  filters?: Pick<SearchParams, 'city_id' | 'category_id' | 'min_price' | 'max_price' | 'condition' | 'audience' | 'attributes' | 'size' | 'sort'>
  /** Default true. */
  alert_on?: boolean
}

export interface UpdateSavedSearchInput {
  alert_on?: boolean
  /** The buyer opened the search: its `new_count` goes back to 0. */
  seen?: true
}

export interface CreateSavedSearchResult {
  data: SavedSearch
  /** `already_saved` when the same words and filters (the sort does not count) were saved before; that search is returned. */
  status: 'saved' | 'already_saved'
}
