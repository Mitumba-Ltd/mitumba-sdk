import { APIClient, APIError } from '../client'
import { withAudienceList } from './categories'

import type {
  BrandIndex,
  BrandIndexParams,
  SizeGuide,
  SizeGuideAudience,
  ListingStatusList,
  Audience,
  AudienceCounts,
  Category,
  CategorySuggestion,
  CategoryAttributes,
  CategoryPage,
  CategoryMenu,
  CategoryTreeNode,
  City,
  Condition,
  CreateListingInput,
  DealsPage,
  DealsParams,
  Listing,
  ListingWithImages,
  ListingImageOrder,
  SoldPrices,
  SoldPricesParams,
  ListingStatus,
  ListingVariants,
  ListingsFeedParams,
  PaginatedResponse,
  PresignImageResponse,
  RecentlyViewedList,
  RecordViewResult,
  SellerStorefront,
  SetVariantsInput,
  SuggestCategoryInput,
  SizeChart,
  SimilarListing,
  Store,
  UpdateListingInput,
  UpdateVariantsInput,
  RequestOptions,
} from '../types'


/** Feed query params with the list values sent as one comma-joined value each. */
function withFeedLists(params: ListingsFeedParams): Record<string, unknown> {
  const { size, ...rest } = withAudienceList(params)
  const sizes = size === undefined ? undefined : typeof size === 'string' ? size : size.join(',')
  return { ...rest, ...(sizes ? { size: sizes } : {}) }
}
export class ListingsModule {
  constructor(private readonly client: APIClient) {}

  /**
   * Shop: ask for a category the tree lacks. The caller must be a member of the shop who may manage
   * its listings (`store:listings.manage`). A decision comes back as a notification and on
   * `categorySuggestions`.
   *
   * Errors: 400 invalid_input; 403 store_forbidden; 404 parent_not_found, listing_not_found;
   * 409 already_suggested (an open suggestion has the same name), too_many_pending (10 open per shop).
   */
  async suggestCategory(input: SuggestCategoryInput, options?: RequestOptions): Promise<CategorySuggestion> {
    return this.client.post<CategorySuggestion>('/listings/category-suggestions', input, options)
  }

  /**
   * Shop: the shop's category suggestions, newest first, up to 50. Any member of the shop.
   *
   * Errors: 403 store_forbidden.
   */
  async categorySuggestions(storeId: string, options?: RequestOptions): Promise<CategorySuggestion[]> {
    return (await this.client.get<{ data: CategorySuggestion[] }>('/listings/category-suggestions', { store_id: storeId }, options)).data
  }
  /**
   * Browse the marketplace feed with optional filters.
   */
  async getFeed(params?: ListingsFeedParams, options?: RequestOptions): Promise<PaginatedResponse<Listing>> {
    // APIClient handles converting params to string|number|boolean properly
    return this.client.get<PaginatedResponse<Listing>>(
      '/listings/feed', 
      (params ? withFeedLists(params) : params) as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  /**
   * The brands that have pieces on sale, by name with a count each, and the index letters. Public. `letter` narrows the list to
   * one letter (`#` for names that start with anything else); `letters` still lists every letter that has a brand.
   */
  async getBrands(params?: BrandIndexParams, options?: RequestOptions): Promise<BrandIndex> {
    return this.client.get<BrandIndex>('/listings/brands', params as unknown as Record<string, string | undefined>, options)
  }

  /** The pieces of one brand (by its slug from `getBrands`): the feed with the brand filter set, with the same other filters and paging. */
  async getByBrand(slug: string, params?: Omit<ListingsFeedParams, 'attributes'>, options?: RequestOptions): Promise<PaginatedResponse<Listing>> {
    return this.getFeed({ ...params, attributes: { brand: slug } }, options)
  }

  /**
   * Get full details of a single listing, including its images. The seller and the shop's team that reads stock
   * also get `views_7d` and `saves_7d`.
   */
  async getById(id: string, options?: RequestOptions): Promise<ListingWithImages> {
    return this.client.get<ListingWithImages>(`/listings/${id}`, undefined, options)
  }

  /**
   * List a piece in a shop, live or as a draft (`status: 'draft'`). Needs `store:listings.manage`
   * in that shop. A draft is seen only by the shop's team until it is published.
   *
   * Errors: 400 invalid_input; 403 store_forbidden, not_a_retail_shop; 404 store_not_found.
   */
  async create(input: CreateListingInput, options?: RequestOptions): Promise<Listing> {
    return this.client.post<Listing>('/listings', input, options)
  }

  /**
   * Change a piece's details, stock or package size. Sold and removed pieces
   * cannot be edited.
   *
   * Errors: 400 invalid_input, listing_immutable; 403 store_forbidden; 404 not_found; 409 use_variants
   * when `price` or `stock_quantity` is sent for a piece with several variants (see `mustUseVariants`).
   */
  async update(id: string, input: UpdateListingInput, options?: RequestOptions): Promise<Listing> {
    return this.client.put<Listing>(`/listings/${id}`, input, options)
  }

  /**
   * Change a piece's status. Publishing a draft (`'active'`) needs a title of 3+ letters, a price
   * of at least KES 50 and at least one photo; otherwise 422 `not_ready` whose message names what
   * is missing (see `notReadyToPublish`).
   *
   * Errors: 400 invalid_transition; 403 store_forbidden; 404 not_found; 422 not_ready.
   */
  async updateStatus(id: string, status: ListingStatus, options?: RequestOptions): Promise<{ ok: boolean; status: ListingStatus }> {
    return this.client.patch<{ ok: boolean; status: ListingStatus }>(`/listings/${id}/status`, { status }, options)
  }

  /**
   * Soft delete a listing (sets status to 'removed').
   */
  async delete(id: string, options?: RequestOptions): Promise<{ ok: boolean }> {
    return this.client.delete<{ ok: boolean }>(`/listings/${id}`, undefined, options)
  }

  /**
   * Get a seller's public storefront.
   */
  async getSellerStorefront(
    sellerId: string,
    params?: { page?: number; page_size?: number },
    options?: RequestOptions
  ): Promise<SellerStorefront> {
    return this.client.get<SellerStorefront>(
      `/listings/seller/${sellerId}`, 
      params as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  /**
   * The home page categories: the second level of the tree (Tops, Dresses, Shoes, ... Fabric).
   * Use `getCategoryTree()` for the whole tree.
   */
  async getCategories(options?: RequestOptions): Promise<Category[]> {
    return this.client.get<Category[]>('/listings/categories', undefined, options)
  }

  /**
   * The whole category tree: Fashion and Home, the home page categories, and their
   * subcategories, each with its picture and listing counts. Cached by the server for minutes.
   */
  async getCategoryTree(options?: RequestOptions): Promise<CategoryTreeNode[]> {
    const response = await this.client.get<{ data: CategoryTreeNode[] }>('/listings/categories/tree', undefined, options)
    return response.data
  }

  /**
   * The sections of the categories menu (Clothing, Shoes and bags, For the home, Buy in bulk) over
   * the same nodes as `getCategoryTree()`, with at most two featured subcategories.
   */
  async getCategoryMenu(options?: RequestOptions): Promise<CategoryMenu> {
    const response = await this.client.get<{ data: CategoryMenu }>('/listings/categories/menu', undefined, options)
    return response.data
  }

  /**
   * A category page by slug or id: the node, its breadcrumbs and its children.
   * Errors: 404 not_found (no such category, or retired).
   */
  async getCategory(slug: string, options?: RequestOptions): Promise<CategoryPage> {
    return this.client.get<CategoryPage>(`/listings/categories/${encodeURIComponent(slug)}`, undefined, options)
  }

  /**
   * What a category asks for when listing: its attributes with their values, and its size systems.
   * With `audience`, only the size systems offered for it. Errors: 404 not_found.
   */
  async getCategoryAttributes(slug: string, params?: { audience?: Audience }, options?: RequestOptions): Promise<CategoryAttributes> {
    return this.client.get<CategoryAttributes>(`/listings/categories/${encodeURIComponent(slug)}/attributes`, params?.audience ? { audience: params.audience } : undefined, options)
  }

  /**
   * List all supported cities.
   */
  async getCities(options?: RequestOptions): Promise<City[]> {
    return this.client.get<City[]>('/listings/cities', undefined, options)
  }

  /**
   * Get trending listings, optionally filtered by category.
   */
  async getTrending(categoryId?: string, options?: RequestOptions): Promise<{ data: Listing[] }> {
    return this.client.get<{ data: Listing[] }>(
      '/listings/trending',
      categoryId ? { category_id: categoryId } : undefined,
      options
    )
  }

  /**
   * Active retail pieces per audience tab (`all`, `women`, `men`, `kids`, `home`) and active bales (`bales`), for the tabs of search and
   * discover. Public. Cached for five minutes by the server.
   */
  async getAudienceCounts(options?: RequestOptions): Promise<{ data: AudienceCounts }> {
    return this.client.get<{ data: AudienceCounts }>('/listings/audience-counts', undefined, options)
  }

  /**
   * Get top-performing stores for the home feed. Each carries `rating` and `reply_time`, null with too little data.
   */
  async getTopStores(options?: RequestOptions): Promise<{ data: Store[] }> {
    return this.client.get<{ data: Store[] }>('/listings/top-stores', undefined, options)
  }

  /**
   * Get personalized "for you" listings (returns recent for anonymous users).
   */
  async getForYou(options?: RequestOptions): Promise<{ data: Listing[] }> {
    return this.client.get<{ data: Listing[] }>('/listings/for-you', undefined, options)
  }

  /**
   * Get a presigned upload URL for a listing image.
   * Index should be between 0 and 9.
   */
  async presignImage(listingId: string, index: number, options?: RequestOptions): Promise<PresignImageResponse> {
    return this.client.post<PresignImageResponse>(`/listings/${listingId}/images/presign`, { index }, options)
  }

  /**
   * Remove one photo of a saved piece. The photos after it close up, so the first stays the cover.
   *
   * @throws {APIError} `404 not_found`, `409 last_photo` (a live piece keeps one photo), `400 listing_immutable`
   * (sold or removed), `403` (not the shop's team).
   */
  async removeImage(listingId: string, imageId: string, options?: RequestOptions): Promise<ListingImageOrder> {
    return this.client.delete<ListingImageOrder>(`/listings/${encodeURIComponent(listingId)}/images/${encodeURIComponent(imageId)}`, undefined, options)
  }

  /**
   * Put the photos of a saved piece in a new order. `imageIds` lists every photo of the piece once, the cover first.
   * The photos keep their addresses; only their places change.
   *
   * @throws {APIError} `409 photos_changed` (the list is not the piece's current photos: reload and retry),
   * `400 invalid_input`, `400 listing_immutable`, `403`.
   */
  async reorderImages(listingId: string, imageIds: string[], options?: RequestOptions): Promise<ListingImageOrder> {
    return this.client.put<ListingImageOrder>(`/listings/${encodeURIComponent(listingId)}/images/order`, { image_ids: imageIds }, options)
  }

  /**
   * Upload an image file directly for a listing.
   * Uses multipart/form-data.
   */
  async uploadImage(listingId: string, file: Blob, index: number, options?: RequestOptions): Promise<{ r2_key: string; image_id: string; url: string }> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('index', String(index))
    return this.client.post<{ r2_key: string; image_id: string; url: string }>(`/listings/${listingId}/images/upload`, formData, options)
  }

  /**
   * Set a listing's options and variants as a whole. Needs `store:listings.manage`. The listing's
   * price becomes the lowest on sale and its stock the total on sale.
   *
   * @throws {APIError} `400 invalid_variants` (with a message saying what does not hold together),
   * `400 invalid_input`, `400 listing_immutable` for a sold or removed piece.
   */
  async setVariants(listingId: string, input: SetVariantsInput, options?: RequestOptions): Promise<ListingVariants> {
    return this.client.put<ListingVariants>(`/listings/${encodeURIComponent(listingId)}/variants`, input, options)
  }

  /**
   * Change price, stock, minimum order, SKU code or status of many variants in one save.
   *
   * @throws {APIError} `400 invalid_variants` for an unknown or archived variant id, `400 invalid_input`.
   */
  async updateVariants(listingId: string, input: UpdateVariantsInput, options?: RequestOptions): Promise<ListingVariants> {
    return this.client.patch<ListingVariants>(`/listings/${encodeURIComponent(listingId)}/variants`, input, options)
  }

  /**
   * Upload the photo of one value of the listing's first option (e.g. the black one).
   *
   * @throws {APIError} `400 not_first_option`, or the same photo errors as `uploadImage`.
   */
  async uploadOptionValuePhoto(listingId: string, valueId: string, file: Blob, options?: RequestOptions): Promise<{ value_id: string; image_url: string }> {
    const formData = new FormData()
    formData.append('file', file)
    return this.client.post<{ value_id: string; image_url: string }>(
      `/listings/${encodeURIComponent(listingId)}/option-values/${encodeURIComponent(valueId)}/photo`, formData, options)
  }

  /**
   * A size chart to start from for a size system: typical measurements the seller corrects.
   *
   * @throws {APIError} `404 not_found` for a system without one (One size).
   */
  async getSizeChartTemplate(systemId: string, options?: RequestOptions): Promise<SizeChart> {
    return this.client.get<SizeChart>(`/listings/size-charts/${encodeURIComponent(systemId)}/template`, undefined, options)
  }

  /**
   * The public size guide: typical body measurements (chest, waist, hip, foot length, height) by audience in cm, and how
   * shoe and dress labels read in other size systems. No sign-in. Errors: 400 invalid_input (another audience).
   */
  async getSizeGuide(params?: { audience?: SizeGuideAudience }, options?: RequestOptions): Promise<SizeGuide> {
    return this.client.get<SizeGuide>('/listings/size-guide', params?.audience ? { audience: params.audience } : undefined, options)
  }

  /** The most ids `getStatuses` may ask about at once. */
  static readonly STATUS_MAX_IDS = 50

  /**
   * Whether listings are still on sale, by id (1 to 50 ids of 32 lower-case hex characters). Public, no sign-in, cacheable
   * for a minute. Answers only each id and its state. Errors: 400 invalid_input; 429 rate_limited.
   */
  async getStatuses(ids: readonly string[], options?: RequestOptions): Promise<ListingStatusList> {
    return this.client.get<ListingStatusList>('/v1/public/listings/status', { ids: ids.join(',') }, options)
  }

  /**
   * Copy a listing as a new draft with its details, options and variants, without its photos or
   * flaws. Returns the draft.
   */
  async duplicate(listingId: string, options?: RequestOptions): Promise<Listing> {
    return this.client.post<Listing>(`/listings/${encodeURIComponent(listingId)}/duplicate`, undefined, options)
  }

  /**
   * Browse the listing feed (alias for getFeed with simplified params).
   */
  async feed(params?: { page?: number; city?: string; category?: string; sort?: string }, options?: RequestOptions): Promise<{ data: Listing[]; page: number }> {
    return this.client.get<{ data: Listing[]; page: number }>(
      '/listings',
      params as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  /**
   * Get a single listing by ID (alias for getById).
   */
  async get(id: string, options?: RequestOptions): Promise<ListingWithImages> {
    return this.getById(id, options)
  }

  /**
   * Full-text search with filters.
   */
  async search(params: { q: string; category?: string; condition?: Condition; min_price?: number; max_price?: number; sort?: string; page?: number }, options?: RequestOptions): Promise<{ data: Listing[]; total: number }> {
    return this.client.get<{ data: Listing[]; total: number }>(
      '/search',
      params as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  /**
   * What similar pieces sold for: a low, a median and a high of the unit prices of finished sales in a category
   * (and the branch below it) and condition, in the caller's market, over the last `days`. For the price step of a
   * new listing. `low`, `median` and `high` are `null` when fewer than 5 sales stand behind them.
   *
   * @throws {APIError} `404 not_found` (unknown category), `400 invalid_input`.
   */
  async getSoldPrices(params: SoldPricesParams, options?: RequestOptions): Promise<SoldPrices> {
    return this.client.get<SoldPrices>('/listings/sold-prices', { ...params }, options)
  }

  /**
   * Get similar listings for a given listing.
   */
  async getSimilar(listingId: string, mode?: 'global' | 'store', options?: RequestOptions): Promise<{ data: SimilarListing[] }> {
    return this.client.get<{ data: SimilarListing[] }>(
      `/listings/${listingId}/similar`,
      mode ? { mode } : undefined,
      options
    )
  }

  /**
   * Record that the signed-in buyer opened a piece. Never throws for a missing piece (`stored: false`). When the answer's `mode` is
   * `device`, keep the row on this device instead.
   */
  async recordView(listingId: string, options?: RequestOptions): Promise<RecordViewResult> {
    return this.client.post<RecordViewResult>(`/listings/recently-viewed/${encodeURIComponent(listingId)}`, undefined, options)
  }

  /** The signed-in buyer's recently viewed pieces, and where the row lives (`mode`). */
  async getRecentlyViewed(options?: RequestOptions): Promise<RecentlyViewedList> {
    return this.client.get<RecentlyViewedList>('/listings/recently-viewed', undefined, options)
  }

  /** Clear the signed-in buyer's recently viewed pieces on the server. */
  async clearRecentlyViewed(options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>('/listings/recently-viewed', undefined, options)
  }

  /**
   * Pieces on sale whose price fell in the last 14 days, biggest drop first (the Deals page). No session needed.
   *
   * @throws {APIError} `400 invalid_input` for a bad parameter.
   */
  async getDeals(params?: DealsParams, options?: RequestOptions): Promise<DealsPage> {
    return this.client.get<DealsPage>('/listings/deals', params as Record<string, string | number | boolean | undefined> | undefined, options)
  }
}

/** Whether an error says a draft is not ready to publish. Its message names what is missing. */
export function notReadyToPublish(error: unknown): boolean {
  return error instanceof APIError && error.code === 'not_ready'
}

/** Whether an error says a piece has several variants, so its price and stock are set per variant. */
export function mustUseVariants(error: unknown): boolean {
  return error instanceof APIError && error.code === 'use_variants'
}
