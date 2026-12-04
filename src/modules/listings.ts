import { APIClient, APIError } from '../client'
import { withAudienceList } from './categories'
import type {
  Audience,
  Category,
  CategoryAttributes,
  CategoryPage,
  CategoryTreeNode,
  City,
  Condition,
  CreateListingInput,
  Listing,
  ListingImage,
  ListingStatus,
  ListingsFeedParams,
  PaginatedResponse,
  PresignImageResponse,
  SellerStorefront,
  SimilarListing,
  Store,
  UpdateListingInput,
  RequestOptions,
} from '../types'

export class ListingsModule {
  constructor(private readonly client: APIClient) {}

  /**
   * Browse the marketplace feed with optional filters.
   */
  async getFeed(params?: ListingsFeedParams, options?: RequestOptions): Promise<PaginatedResponse<Listing>> {
    // APIClient handles converting params to string|number|boolean properly
    return this.client.get<PaginatedResponse<Listing>>(
      '/listings/feed', 
      (params ? withAudienceList(params) : params) as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  /**
   * Get full details of a single listing, including its images.
   */
  async getById(id: string, options?: RequestOptions): Promise<Listing & { images: ListingImage[] }> {
    return this.client.get<Listing & { images: ListingImage[] }>(`/listings/${id}`, undefined, options)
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
   * Errors: 400 invalid_input, listing_immutable; 403 store_forbidden; 404 not_found.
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
   * Get top-performing stores for the home feed.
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
  async get(id: string, options?: RequestOptions): Promise<Listing & { images: ListingImage[] }> {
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
   * Get similar listings for a given listing.
   */
  async getSimilar(listingId: string, mode?: 'global' | 'store', options?: RequestOptions): Promise<{ data: SimilarListing[] }> {
    return this.client.get<{ data: SimilarListing[] }>(
      `/listings/${listingId}/similar`,
      mode ? { mode } : undefined,
      options
    )
  }
}

/** Whether an error says a draft is not ready to publish. Its message names what is missing. */
export function notReadyToPublish(error: unknown): boolean {
  return error instanceof APIError && error.code === 'not_ready'
}
