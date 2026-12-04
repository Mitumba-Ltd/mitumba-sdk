import type { AttributeFilters, Audience, Condition, Listing } from './listings'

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
}

/** A suggestion as the buyer types. */
export interface SearchSuggestion {
  kind: 'category' | 'brand' | 'model' | 'query'
  label: string
  slug: string | null
  /** What to search when it is picked. */
  query: string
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
