import { APIClient } from '../client'
import { withAudienceList } from './categories'
import type { Collection, CollectionPage, CollectionPageParams, SearchParams, SearchResponse, SearchSuggestion, SearchUnderstanding, SearchHistoryItem, SaveSearchInput, TrendingTerm, SavedSearch, CreateSavedSearchInput, CreateSavedSearchResult, UpdateSavedSearchInput, RequestOptions } from '../types'

/** A signed-in buyer's saved searches (`search.savedSearches`). Every call needs a session. */
export class SavedSearchesModule {
  constructor(private readonly client: APIClient) {}

  /** The buyer's saved searches, newest first, optionally of one market. */
  async list(params?: { market?: string }, options?: RequestOptions): Promise<{ data: SavedSearch[] }> {
    return this.client.get<{ data: SavedSearch[] }>('/search/saved', params?.market ? { market: params.market } : undefined, options)
  }

  /**
   * Save the words and filters of a results page.
   *
   * @throws {APIError} `400 invalid_input` (no words and no filter, an unknown filter),
   * `404 market_not_found`, `409 saved_search_limit` (30 per market).
   */
  async create(input: CreateSavedSearchInput, options?: RequestOptions): Promise<CreateSavedSearchResult> {
    const { filters, ...rest } = input
    return this.client.post<CreateSavedSearchResult>('/search/saved', { ...rest, ...(filters ? { filters: withAudienceList(filters) } : {}) }, options)
  }

  /**
   * Switch alerts on or off, or mark the search opened.
   *
   * @throws {APIError} `404 not_found` (not the buyer's), `400 invalid_input`.
   */
  async update(id: string, input: UpdateSavedSearchInput, options?: RequestOptions): Promise<{ data: SavedSearch }> {
    return this.client.patch<{ data: SavedSearch }>(`/search/saved/${encodeURIComponent(id)}`, input, options)
  }

  /** Remove a saved search. */
  async remove(id: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/search/saved/${encodeURIComponent(id)}`, undefined, options)
  }
}

export class SearchModule {
  /** Saved searches of the signed-in buyer. */
  public readonly savedSearches: SavedSearchesModule

  constructor(private readonly client: APIClient) {
    this.savedSearches = new SavedSearchesModule(client)
  }

  /**
   * Search: the query is read for categories, brands, models, colours, sizes, conditions, audience
   * and prices, corrected when a word matches nothing, and relaxed rather than coming back empty.
   *
   * @throws {APIError} `400 invalid_input`, including no `q` and no filter.
   */
  async query(params: SearchParams, options?: RequestOptions): Promise<SearchResponse> {
    const { ignore, exact, ...rest } = params
    return this.client.get<SearchResponse>(
      '/search',
      {
        ...withAudienceList(rest),
        ...(ignore && ignore.length > 0 ? { ignore: ignore.join(',') } : {}),
        ...(exact ? { exact: 1 } : {}),
      } as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  /**
   * Suggestions as the buyer types: collections, categories (with their piece counts), brands, models, shops and popular
   * searches. Under 2 characters, none. Shops are those of `market` (the buyer's market code), else of the signed-in buyer's
   * market; with neither, none.
   */
  async suggest(q: string | { q: string; market?: string }, options?: RequestOptions): Promise<SearchSuggestion[]> {
    const query = typeof q === 'string' ? { q } : { q: q.q, ...(q.market ? { market: q.market } : {}) }
    return (await this.client.get<{ items: SearchSuggestion[] }>('/search/autocomplete', query, options)).items
  }

  /** Active collections, in order: the featured ones (home page), or those of a category's branch (on it, under it or above it). */
  async collections(params?: { featured?: boolean; category?: string }, options?: RequestOptions): Promise<Collection[]> {
    const query = params?.category ? { category: params.category } : params?.featured ? { featured: 1 } : undefined
    return (await this.client.get<{ data: Collection[] }>('/search/collections', query, options)).data
  }

  /**
   * A collection and a page of its live results, with its filters as removable chips.
   *
   * @throws {APIError} `404 not_found` (no such collection, or retired); `400 invalid_input`.
   */
  async collection(slug: string, params?: CollectionPageParams, options?: RequestOptions): Promise<CollectionPage> {
    const { ignore, ...rest } = params ?? {}
    return this.client.get<CollectionPage>(
      `/search/collections/${encodeURIComponent(slug)}`,
      { ...rest, ...(ignore && ignore.length > 0 ? { ignore: ignore.join(',') } : {}) } as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  /** Record the result opened from a search, by its `search_id`. Never throws. */
  async click(searchId: string, listingId: string, options?: RequestOptions): Promise<void> {
    await this.client.get<unknown>('/search/click', { search_id: searchId, listing_id: listingId }, options).catch(() => undefined)
  }

  /**
   * Get trending search terms.
   */
  async trending(params?: { city_id?: string }, options?: RequestOptions): Promise<{ terms: TrendingTerm[] }> {
    return this.client.get<{ terms: TrendingTerm[] }>(
      '/search/trending',
      params as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  /**
   * Get the user's search history.
   */
  async getHistory(options?: RequestOptions): Promise<{ data: SearchHistoryItem[] }> {
    return this.client.get<{ data: SearchHistoryItem[] }>('/search/history', undefined, options)
  }

  /**
   * Save a search query to history.
   */
  async saveHistory(input: SaveSearchInput, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>('/search/history', input, options)
  }
}

/** A removable chip for a part of the query that was understood. */
export interface UnderstoodChip {
  /** What `SearchParams.ignore` takes to leave it out. */
  part: string
  label: string
}

const amount = (value: number) => value.toLocaleString('en-US')

/** The chips for what a query was read as, in reading order: what, which brand, colour, size, for whom, condition, price. */
export function understoodChips(understanding: SearchUnderstanding): UnderstoodChip[] {
  const chips: UnderstoodChip[] = []
  if (understanding.category) chips.push({ part: 'category', label: understanding.category.label })
  if (understanding.model) chips.push({ part: 'model', label: understanding.model.label })
  else if (understanding.brand) chips.push({ part: 'brand', label: understanding.brand.label })
  for (const colour of understanding.colours) chips.push({ part: `colour:${colour.slug}`, label: colour.label })
  if (understanding.size) chips.push({ part: 'size', label: `Size ${understanding.size.value}` })
  if (understanding.audience) chips.push({ part: 'audience', label: understanding.audience.label })
  if (understanding.conditions.length === 1) chips.push({ part: 'condition', label: understanding.conditions[0] === 'new' ? 'New' : understanding.conditions[0]!.replace('_', ' ') })
  else if (understanding.conditions.length > 1) chips.push({ part: 'condition', label: understanding.conditions.includes('new') ? 'Any condition' : 'Second-hand' })
  const { min_price: min, max_price: max } = understanding
  if (min !== null && max !== null) chips.push({ part: 'price', label: `${amount(min)} to ${amount(max)}` })
  else if (max !== null) chips.push({ part: 'price', label: `Under ${amount(max)}` })
  else if (min !== null) chips.push({ part: 'price', label: `Over ${amount(min)}` })
  return chips
}
