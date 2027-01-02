import { APIClient, APIError } from '../client'
import { auditQuery } from './store-audit'
import type {
  WholesaleStore, WholesaleDepot, UpdateDepotInput, Bale, MyBalesResult, BaleDetail, BaleFeedItem, BaleStatus, BaleAlert, BaleAlertBalesParams, BaleAlertInput, BaleAlertList, BaleAlertUpdate, WholesalerPage, WholesalerList, WholesalerListParams,
  CreateBaleInput, UpdateBaleInput, SetBaleVariantsInput, UpdateBaleVariantsInput, BaleOptionValueImageResult,
  CategoryTreeNode, CategoryAttributes, SaveWholesaleStoreInput, WholesalePlacements, WholesaleForYou, BusinessBuyerProfile, SaveBusinessBuyerInput, RestockList, MyBalesSort, AddDepotInput, DepotRegion, BaleDeliveryQuoteInput, BaleDeliveryQuotes, WholesaleFeedParams,
  AcceptedBaleQuoteCounter, BaleQuoteCounter, BaleQuoteCounterInput, BaleOrder, BaleOrderCollection, BaleOrderCollectionInput, BaleOrderEvent, BaleOrderStatus, CreateBaleOrderInput, CreatedBaleOrder,
  BaleImageUploadResult, WholesaleAnalytics, PresignImageResponse, BaleOrderAction, MyWholesaleStore, WholesaleEarnings,
  StoreMembers, InvitableStoreRole, InviteToStoreInput, InviteToStoreResult, StoreInvitationListItem, StoreAuditPage, StoreAuditParams, StoreAuditAction,
  BaleQuoteRequest, BaleQuoteRequestDetail, BaleQuoteTerms, BaleQuote, CreateBaleQuoteRequestInput, StoreBaleQuoteRequest,
  StoreBaleQuoteRequestsParams, SendBaleQuoteInput, BaleFulfillment,
  BaleCart, AddToBaleCartInput, AddedBaleCartLine, CreateBaleCheckoutInput, CreatedBaleCheckout, BaleCheckout,
  StoreAway, RequestOptions,
  QuoteThread, QuoteThreadPage, QuoteThreadTimelinePage, QuoteThreadReadCursor, QuoteThreadSide, ListQuoteThreadsParams, ListQuoteThreadMessagesParams,
  SendQuoteThreadMessageInput, SendQuoteThreadMessageResult,
} from '../types'

/**
 * The header that names the wholesale store a request is about, for someone on more than one
 * wholesale team. Without it the server uses the store the caller owns, or their only one.
 */
export const WHOLESALE_STORE_HEADER = 'X-Mitumba-Wholesale-Store-Id'

/** Request options that name the wholesale store, merged into `options`. */
export function forWholesaleStore(storeId: string, options?: RequestOptions): RequestOptions {
  return { ...options, headers: { ...options?.headers, [WHOLESALE_STORE_HEADER]: storeId } }
}

function requestThreadsBase(wholesaleStoreId: string | undefined): string {
  return wholesaleStoreId === undefined
    ? '/notify/v2/inboxes/buyer/quote-threads'
    : `/notify/v2/inboxes/wholesale/${encodeURIComponent(wholesaleStoreId)}/quote-threads`
}

function compact(query: object): Record<string, string | number | boolean | undefined> | undefined {
  const entries = Object.entries(query).filter(([, value]) => value !== undefined) as Array<[string, string | number | boolean]>
  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

/** The `data` of a messaging v2 answer (`{ api_version: 2, data }`), refusing anything that is not one or fails the shape check. */
function unwrapV2<T>(value: unknown, valid: (data: unknown) => boolean): T {
  const answer = value as { api_version?: unknown; data?: unknown } | null
  if (answer === null || typeof answer !== 'object' || answer.api_version !== 2 || answer.data === null || typeof answer.data !== 'object' || !valid(answer.data)) {
    throw new APIError(502, { error: 'invalid_response' })
  }
  return answer.data as T
}

export class WholesaleModule {
  constructor(private readonly client: APIClient) {}

  // ── Wholesale Store ──

  /** Get the current user's wholesale store and depots. */
  async getWholesaleStore(options?: RequestOptions): Promise<{ store: WholesaleStore | null; depots?: WholesaleDepot[] }> {
    return this.client.get<{ store: WholesaleStore | null; depots?: WholesaleDepot[] }>('/listings/wholesale/store', undefined, options)
  }

  /** Create or update the wholesale store (bale_seller only). */
  async saveWholesaleStore(input: SaveWholesaleStoreInput, options?: RequestOptions): Promise<{ id: string; verified?: boolean }> {
    return this.client.post<{ id: string; verified?: boolean }>('/listings/wholesale/store', input, options)
  }

  /**
   * Add a depot to the wholesale store. `region_id` is the county it dispatches from, a region id from
   * `markets.regions('KE')`; leave it out to set it later with `updateDepot`.
   *
   * Auth: store team with `store:settings.manage`.
   * Errors: 400 invalid_input; 400 invalid_region (not one of the market's region ids); 401 unauthorized; 403 forbidden.
   */
  async addDepot(input: AddDepotInput, options?: RequestOptions): Promise<DepotRegion> {
    return this.client.post<DepotRegion>('/listings/wholesale/store/depots', input, options)
  }

  /**
   * Change a depot's county and/or its opening hours: a field left out stays as it is, `null` clears it. The depot
   * must belong to the caller's wholesale store.
   *
   * Auth: store team with `store:settings.manage`.
   * Errors: 400 invalid_input (no field sent, a bad time, a close not after the open, no open day, or an unknown key); 400 invalid_region; 401 unauthorized; 403 forbidden;
   * 404 depot_not_found.
   */
  async updateDepot(id: string, input: UpdateDepotInput, options?: RequestOptions): Promise<DepotRegion> {
    return this.client.patch<DepotRegion>(`/listings/wholesale/store/depots/${id}`, input, options)
  }

  /** Remove a depot. */
  async removeDepot(id: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/wholesale/store/depots/${id}`, undefined, options)
  }

  /**
   * Upload the wholesale store's logo (an image file). The new address is saved on the store at once.
   *
   * Auth: store team with `store:settings.manage`.
   * Errors: 400 invalid_file; 401 unauthorized; 403 store_forbidden; 404 not_found.
   */
  async uploadLogo(storeId: string, file: Blob, options?: RequestOptions): Promise<{ url: string }> {
    const formData = new FormData()
    formData.append('file', file)
    return this.client.post<{ url: string }>(`${this.teamPath(storeId)}/logo`, formData, options)
  }

  // ── Away mode ──

  /**
   * The store's away state, and how many bale orders still need it. While away the store takes no new bale orders:
   * adding its bales to the cart and checking out answer 409 `store_away`. `store:settings.manage`.
   *
   * Errors: 403 store_forbidden; 404 not_found.
   */
  async getAway(storeId: string, options?: RequestOptions): Promise<StoreAway> {
    return this.client.get<StoreAway>(`${this.teamPath(storeId)}/away`, undefined, options)
  }

  /**
   * Go away until `until` (an ISO date-time at most 30 days ahead). Only with no open bale orders. `store:settings.manage`.
   *
   * Errors: 400 invalid_input, invalid_away_date; 403 store_forbidden; 404 not_found; 409 store_has_open_orders (`body.open_orders`).
   */
  async setAway(storeId: string, until: string, options?: RequestOptions): Promise<StoreAway> {
    return this.client.put<StoreAway>(`${this.teamPath(storeId)}/away`, { until }, options)
  }

  /** Come back before the return date. Nothing changes for a store that is not away. `store:settings.manage`. */
  async returnFromAway(storeId: string, options?: RequestOptions): Promise<StoreAway> {
    return this.client.delete<StoreAway>(`${this.teamPath(storeId)}/away`, undefined, options)
  }

  // ── Bale delivery ──

  /**
   * Price delivering `qty` bales of one variant to a saved address (`address_id`) or to a
   * `destination` (an address or a point), before any order. Where the bales ship from is the bale's
   * depot county and is never sent. Answers `{ options, band, pieces, weight_kg }`, each option with a
   * `quote_id`, `per_bale` and `total` as `{ currency, minor_units }` and an `expires_at`. Hub methods
   * carry the collection `hub`. When nothing can be offered the answer is `{ options: [], reason, pieces,
   * weight_kg }` with `reason` `'not_served'` (no carrier serves the lane) or `'too_heavy'`; that is a
   * result, not an error. Stock is not checked here.
   *
   * Auth: signed in (`POST /logistics/bale-quotes`).
   * Errors: 400 invalid_input; 401 unauthorized; 404 bale_not_found, variant_not_found, address_not_found;
   * 409 origin_not_set (the wholesaler has not set a dispatch county; offer pickup), bale_weight_invalid.
   */
  async quoteBaleDelivery(input: BaleDeliveryQuoteInput, options?: RequestOptions): Promise<BaleDeliveryQuotes> {
    return this.client.post<BaleDeliveryQuotes>('/logistics/bale-quotes', input, options)
  }

  // ── Bales ──

  // ── Where bales are found ──

  /** Which bale placements are on (public), to decide whether to show their entry points. */
  async placements(options?: RequestOptions): Promise<WholesalePlacements> {
    return this.client.get<WholesalePlacements>('/listings/wholesale/placements', undefined, options)
  }

  /**
   * The "Restock by the bale" strip for the signed-in caller: `{ show, reasons, bales }`. Computed on
   * request from the caller's own account data, never stored, and the reasons are for the caller alone.
   * `show` is false, with empty `reasons` and `bales`, when there is nothing to show or `home_intent`
   * is off (see `placements`).
   *
   * Errors: 401 unauthorized (not signed in).
   */
  async forYou(options?: RequestOptions): Promise<WholesaleForYou> {
    return this.client.get<WholesaleForYou>('/listings/wholesale/for-you', undefined, options)
  }

  /** The caller's business buyer profile, or null. */
  async buyerProfile(options?: RequestOptions): Promise<{ profile: BusinessBuyerProfile | null }> {
    return this.client.get<{ profile: BusinessBuyerProfile | null }>('/listings/wholesale/buyer-profile', undefined, options)
  }

  /**
   * Save the caller's business buyer profile. It is not a seller account and changes no role. A bale
   * order of `BALE_BUYER_PROFILE_FROM_KES` or more needs one.
   *
   * Errors: 400 invalid_input; 401 unauthorized.
   */
  async saveBuyerProfile(input: SaveBusinessBuyerInput, options?: RequestOptions): Promise<{ profile: BusinessBuyerProfile }> {
    return this.client.put<{ profile: BusinessBuyerProfile }>('/listings/wholesale/buyer-profile', input, options)
  }

  /**
   * The bales offered to a retail shop to restock what it sells (`store:listings.read`).
   *
   * Errors: 403 store_forbidden; 404 not_found.
   */
  async restock(storeId: string, options?: RequestOptions): Promise<RestockList> {
    return this.client.get<RestockList>(`/listings/stores/${encodeURIComponent(storeId)}/restock`, undefined, options)
  }

  // ── Bale catalogue ──

  /** The bale category tree, with active bale counts (public). A bale goes on a leaf. */
  async baleCategories(options?: RequestOptions): Promise<{ data: CategoryTreeNode[] }> {
    return this.client.get<{ data: CategoryTreeNode[] }>('/listings/wholesale/categories', undefined, options)
  }

  /**
   * What a bale category asks for: its attributes with their values and requirements, and the
   * weight system (public).
   *
   * Errors: 404 not_found (not a bale category).
   */
  async baleCategoryAttributes(categoryId: string, options?: RequestOptions): Promise<CategoryAttributes> {
    return this.client.get<CategoryAttributes>(`/listings/wholesale/categories/${encodeURIComponent(categoryId)}/attributes`, undefined, options)
  }

  /**
   * Create a bale with its details, attributes, options and variants (requires a verified wholesale
   * store and `store:listings.manage`). A draft unless `status` says otherwise. Publishing needs the
   * category's required attributes (a grade option counts), a variant on sale, and on a mixed
   * category the contents.
   *
   * Errors: 400 invalid_input, invalid_category, category_too_broad, invalid_depot, invalid_attributes,
   * invalid_variants; 403 not_verified, store_forbidden; 409 retired_category; 422 not_ready.
   */
  async createBale(input: CreateBaleInput, options?: RequestOptions): Promise<{ id: string; status: BaleStatus }> {
    return this.client.post<{ id: string; status: BaleStatus }>('/listings/bales', input, options)
  }

  /**
   * Set a bale's options and variants as a whole. An option at the same position with the same name,
   * a value, and a combination keep their ids; a combination that went is archived. Returns the bale.
   *
   * Errors: 400 invalid_input, invalid_variants; 404 not_found; 422 not_ready (a live bale needs a
   * variant on sale).
   */
  async setBaleVariants(baleId: string, input: SetBaleVariantsInput, options?: RequestOptions): Promise<BaleDetail> {
    return this.client.put<BaleDetail>(`/listings/bales/${encodeURIComponent(baleId)}/variants`, input, options)
  }

  /** Change some variants' price, stock, minimum, lot, weight or pieces at once. Errors as `setBaleVariants`. */
  async updateBaleVariants(baleId: string, input: UpdateBaleVariantsInput, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.patch<{ ok: true }>(`/listings/bales/${encodeURIComponent(baleId)}/variants`, input, options)
  }

  /**
   * Upload a photo of an option value's sample pieces ("Grade A laid out"). Uses multipart/form-data.
   *
   * Errors: 400 invalid_image; 404 not_found.
   */
  async uploadBaleOptionValueImage(baleId: string, valueId: string, file: Blob, options?: RequestOptions): Promise<BaleOptionValueImageResult> {
    const formData = new FormData()
    formData.append('file', file)
    return this.client.post<BaleOptionValueImageResult>(`/listings/bales/${encodeURIComponent(baleId)}/option-values/${encodeURIComponent(valueId)}/image`, formData, options)
  }

  /** Remove an option value's photo. Errors: 404 not_found. */
  async removeBaleOptionValueImage(baleId: string, valueId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/bales/${encodeURIComponent(baleId)}/option-values/${encodeURIComponent(valueId)}/image`, undefined, options)
  }

  /**
   * The approved wholesalers, verified first, then by trust score and name, with how many bales each has on sale. Signed in.
   * `page_size` is 1 to 50 (default 20). Errors: 400 invalid_input.
   */
  async listWholesalers(params: WholesalerListParams = {}, options?: RequestOptions): Promise<WholesalerList> {
    return this.client.get<WholesalerList>('/listings/wholesale/wholesalers', params as Record<string, string | number | boolean | undefined>, options)
  }

  /**
   * One wholesaler's public page: details, STI, how fast it answers restock requests, its depots with their bale counts and its newest
   * active bales. Only an approved wholesaler has one. Errors: 404 not_found.
   */
  async getWholesalerBySlug(slug: string, options?: RequestOptions): Promise<WholesalerPage> {
    return this.client.get<WholesalerPage>(`/listings/wholesale/wholesalers/${encodeURIComponent(slug)}`, undefined, options)
  }

  /** The caller's saved bale alerts, each with how many matching bales are new since they last looked. Signed in. */
  async listBaleAlerts(options?: RequestOptions): Promise<BaleAlertList> {
    return this.client.get<BaleAlertList>('/listings/wholesale/alerts', undefined, options)
  }

  /**
   * Save an alert (at most `BaleAlertList.limit` per person; at least one criterion). It looks at the caller's market and counts bales
   * listed after now as new. Errors: 400 invalid_input, invalid_category; 409 too_many_alerts.
   */
  async createBaleAlert(input: BaleAlertInput, options?: RequestOptions): Promise<BaleAlert> {
    return this.client.post<BaleAlert>('/listings/wholesale/alerts', input, options)
  }

  /** Change an alert: only what is sent changes, `null` clears a criterion; `enabled` switches it on or off. Errors: 404 not_found. */
  async updateBaleAlert(id: string, input: BaleAlertUpdate, options?: RequestOptions): Promise<BaleAlert> {
    return this.client.patch<BaleAlert>(`/listings/wholesale/alerts/${encodeURIComponent(id)}`, input, options)
  }

  async removeBaleAlert(id: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/wholesale/alerts/${encodeURIComponent(id)}`, undefined, options)
  }

  /** The caller looked: the named alerts (all when `ids` is left out) stop counting the bales listed so far as new. */
  async markBaleAlertsSeen(ids?: string[], options?: RequestOptions): Promise<{ ok: true; seen_at: string }> {
    return this.client.post<{ ok: true; seen_at: string }>('/listings/wholesale/alerts/seen', ids ? { ids } : {}, options)
  }

  /** The active bales that match one alert, newest first; `new: true` keeps those listed since it was last seen. */
  async getBaleAlertBales(id: string, params?: BaleAlertBalesParams, options?: RequestOptions): Promise<{ data: BaleFeedItem[]; limit: number; offset: number }> {
    const query = { ...(params?.new ? { new: 1 } : {}), ...(params?.limit !== undefined ? { limit: params.limit } : {}), ...(params?.offset !== undefined ? { offset: params.offset } : {}) }
    return this.client.get<{ data: BaleFeedItem[]; limit: number; offset: number }>(`/listings/wholesale/alerts/${encodeURIComponent(id)}/bales`, query, options)
  }

  /** Get a bale by ID (public): its options, variants with what is left, details and photos. */
  async getBale(id: string, options?: RequestOptions): Promise<BaleDetail> {
    return this.client.get<BaleDetail>(`/listings/bales/${id}`, undefined, options)
  }

  /**
   * Update a bale's details. Only what is sent changes. Publishing checks the bale is ready, as
   * `createBale` does; a refused request changes nothing.
   *
   * Errors: as `createBale`, and 404 not_found.
   */
  async updateBale(id: string, input: UpdateBaleInput, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.patch<{ ok: true }>(`/listings/bales/${id}`, input, options)
  }

  /** Soft-delete a bale. */
  async removeBale(id: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/bales/${id}`, undefined, options)
  }

  /**
   * Get all bales for the current user's wholesale store. Each has a cover photo, how many orders it has had and
   * whether it is running low, and how often its page was opened; the result carries the low-stock threshold. `sort`
   * orders the list: `newest` (default), `views` (last 7 days), `orders`, `stock` (fewest available first),
   * `price_asc` or `price_desc`; an unknown value is `400 invalid_input`.
   */
  async myBales(options?: RequestOptions & { sort?: MyBalesSort }): Promise<MyBalesResult> {
    const { sort, ...request } = options ?? {}
    return this.client.get<MyBalesResult>('/listings/wholesale/mine/bales', sort ? { sort } : undefined, options ? request : undefined)
  }

  // ── Bale Images ──

  /**
   * Presign a bale image upload slot (requires the owning wholesale store).
   *
   * @param baleId - The bale to attach the image to
   * @param index - The slot index; slot 0 is the cover
   * @returns The storage key and image id for the slot
   * @throws {APIError} On network or server errors
   */
  async presignBaleImage(baleId: string, index: number, options?: RequestOptions): Promise<PresignImageResponse> {
    return this.client.post<PresignImageResponse>(`/listings/bales/${baleId}/images/presign`, { index }, options)
  }

  /**
   * Upload a bale image file directly. Uses multipart/form-data. Slot 0 is the cover.
   *
   * @param baleId - The bale to attach the image to
   * @param file - The image file as a `Blob` (React Native passes a `{ uri, name, type }` part)
   * @param index - The slot index; slot 0 is the cover
   * @returns The storage key, image id, and public URL
   * @throws {APIError} On network or server errors
   */
  async uploadBaleImage(baleId: string, file: Blob, index: number, options?: RequestOptions): Promise<BaleImageUploadResult> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('index', String(index))
    return this.client.post<BaleImageUploadResult>(`/listings/bales/${baleId}/images/upload`, formData, options)
  }

  /**
   * Remove a bale image from its slot (requires the owning wholesale store).
   *
   * @param baleId - The bale whose image is being removed
   * @param index - The slot index; slot 0 is the cover
   * @returns `{ ok: true }` on success
   * @throws {APIError} On network or server errors
   */
  async removeBaleImage(baleId: string, index: number, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/bales/${baleId}/images/${index}`, undefined, options)
  }

  // ── Feed ──

  /** Browse the wholesale bale feed (public). */
  async wholesaleFeed(params?: WholesaleFeedParams, options?: RequestOptions): Promise<{ data: BaleFeedItem[]; limit: number; offset: number }> {
    return this.client.get<{ data: BaleFeedItem[]; limit: number; offset: number }>(
      '/listings/wholesale/feed',
      params as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  // ── Bale Orders ──

  /**
   * Create a bale order (buyer) for a variant, at its price. The quantity is at least the variant's
   * minimum (its minimum when omitted) and at most what is left. Unpaid orders hold their bales for
   * 30 minutes.
   *
   * Errors: 400 invalid_input, bale_unavailable, own_bale, variant_required, variant_unavailable,
   * below_minimum, delivery_required (a 'courier' order needs delivery_quote_id and ddress_id),
   * delivery_not_allowed (a 'pickup' order carries neither); 404 address_not_found; 422 bale_quote_invalid;
   * 409 bale_quote_expired, bale_quote_claimed, delivery_unavailable; 503 delivery_unavailable;
   * 409 not_enough_stock (with `available`), buyer_profile_required (an order of
   * `BALE_BUYER_PROFILE_FROM_KES` or more without a business buyer profile; with `from_minor`).
   *
   * With `quote_id` the order is placed from a quote (see `acceptQuote`): the quote's variant, quantity and unit
   * price are used, the request closes and the other quotes are superseded. Further errors: 404 quote_not_found;
   * 409 quote_expired, quote_superseded, quote_taken (an order already holds it), request_closed;
   * 422 quote_mismatch (bale, variant or quantity differ from the quote); 400 fulfilment_not_offered.
   */
  async createBaleOrder(input: CreateBaleOrderInput, options?: RequestOptions): Promise<CreatedBaleOrder> {
    return this.client.post<CreatedBaleOrder>('/listings/bale-orders', input, options)
  }

  /** Get the buyer's bale orders. */
  async myBaleOrders(options?: RequestOptions): Promise<{ data: BaleOrder[] }> {
    return this.client.get<{ data: BaleOrder[] }>('/listings/bale-orders/mine', undefined, options)
  }

  /** Get incoming bale orders (seller). */
  async incomingBaleOrders(options?: RequestOptions): Promise<{ data: BaleOrder[] }> {
    return this.client.get<{ data: BaleOrder[] }>('/listings/wholesale/orders', undefined, options)
  }

  /** Get a bale order by ID with event timeline. */
  async getBaleOrder(id: string, options?: RequestOptions): Promise<BaleOrder & { events: BaleOrderEvent[] }> {
    return this.client.get<BaleOrder & { events: BaleOrderEvent[] }>(`/listings/bale-orders/${id}`, undefined, options)
  }

  /**
   * Move a bale order on. The store's team confirms and dispatches (`store:orders.fulfil`); only the
   * buyer confirms receipt.
   *
   * Errors: 400 invalid_action; 403 forbidden, store_forbidden; 404 not_found; 409 invalid_state.
   */
  async transitionBaleOrder(id: string, action: BaleOrderAction, options?: RequestOptions): Promise<{ ok: true; status: BaleOrderStatus }> {
    return this.client.post<{ ok: true; status: BaleOrderStatus }>(`/listings/bale-orders/${id}/transition`, { action }, options)
  }

  /**
   * Set or change when a bale order is collected from the depot (the store's team, `store:orders.fulfil`). One slot per
   * order: a second call replaces it. Only while the order is paid or confirmed.
   *
   * Errors: 400 invalid_input, invalid_slot (shorter than 15 minutes or longer than 12 hours), slot_in_past,
   * slot_too_far (more than 30 days ahead); 403 store_forbidden; 404 not_found; 409 order_not_collectable.
   */
  async setOrderCollection(orderId: string, input: BaleOrderCollectionInput, options?: RequestOptions): Promise<{ order_id: string; collection: BaleOrderCollection }> {
    return this.client.put<{ order_id: string; collection: BaleOrderCollection }>(`/listings/wholesale/orders/${encodeURIComponent(orderId)}/collection`, input, options)
  }

  /** Clear the collection slot of a bale order. Same permission and errors as `setOrderCollection`. */
  async clearOrderCollection(orderId: string, options?: RequestOptions): Promise<{ order_id: string; collection: null }> {
    return this.client.delete<{ order_id: string; collection: null }>(`/listings/wholesale/orders/${encodeURIComponent(orderId)}/collection`, undefined, options)
  }

  // ── Bale cart and checkout ──

  /**
   * The bale cart (buyer): separate from the retail cart, lines grouped by wholesaler. Each line shows what is left
   * and the minimum order, read live. A line that can no longer be bought stays, with `problem` set and `buyable`
   * false, and is left out of the totals.
   *
   * Auth: signed in. Errors: 401 unauthorized.
   */
  async baleCart(options?: RequestOptions): Promise<BaleCart> {
    return this.client.get<BaleCart>('/listings/bale-cart', undefined, options)
  }

  /**
   * Add a bale variant to the bale cart, or the line of a quote (`acceptQuote`), which keeps the quote's price and
   * quantity. Adding what is already in the cart changes nothing (`already_in_cart`).
   *
   * Auth: signed in.
   * Errors: 400 invalid_input, bale_unavailable, own_bale, variant_unavailable, variant_required (a bale with several
   * variants and none named), below_minimum (with `minimum`); 401 unauthorized; 404 quote_not_found; 409 cart_full
   * (50 lines), not_enough_stock (with `available`), quote_expired, quote_superseded, quote_taken, request_closed.
   */
  async addToBaleCart(input: AddToBaleCartInput, options?: RequestOptions): Promise<AddedBaleCartLine> {
    return this.client.post<AddedBaleCartLine>('/listings/bale-cart/items', input, options)
  }

  /**
   * Change the quantity of a bale cart line.
   *
   * Auth: signed in. Errors: 400 invalid_quantity, below_minimum (with `minimum`); 401 unauthorized;
   * 404 not_in_cart; 409 variant_unavailable, not_enough_stock (with `available`), quote_quantity_locked.
   */
  async changeBaleCartQuantity(lineId: string, qty: number, options?: RequestOptions): Promise<{ id: string; qty: number }> {
    return this.client.patch<{ id: string; qty: number }>(`/listings/bale-cart/items/${encodeURIComponent(lineId)}`, { qty }, options)
  }

  /** Remove a line from the bale cart. Removing a line that is not there is not an error. Auth: signed in. */
  async removeFromBaleCart(lineId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/bale-cart/items/${encodeURIComponent(lineId)}`, undefined, options)
  }

  /**
   * Check out picked lines of the bale cart: one bale order per line, each with its own delivery (a courier line
   * names a delivery quote from `quoteBaleDelivery` and a saved address; a pickup line neither), grouped under one
   * checkout that is paid with one payment. Every order holds its bales for 30 minutes, and the checkout's `due_at` is
   * the earliest of those holds. The cart lines stay in the cart until the checkout is paid.
   *
   * The checkout and every one of its orders are written together, or none is: a delivery quote that is refused
   * gives back the ones already taken. A repeated request with the same `idempotency_key` and lines answers the same
   * checkout (200); the first answers 201. The KES 100,000 business buyer rule applies to the whole checkout.
   *
   * Auth: signed in.
   * Errors: 400 invalid_input, invalid_selection, delivery_required, delivery_not_allowed, own_bale,
   * fulfilment_not_offered; 401 unauthorized; 404 address_not_found, quote_not_found; 409 bale_checkout_unavailable
   * (not open yet), checkout_payment_in_progress (with `checkout_id`: an open checkout of the caller's comes first),
   * idempotency_conflict, bale_unavailable, variant_unavailable, below_minimum, not_enough_stock (with `lines`),
   * quote_expired, quote_superseded, quote_taken, request_closed, quotes_same_request, buyer_profile_required (with
   * `from_minor`), bale_quote_claimed, bale_quote_expired; 422 bale_quote_invalid, quote_mismatch;
   * 503 delivery_unavailable. A refusal about one line names it in `cart_item_id`.
   */
  async createBaleCheckout(input: CreateBaleCheckoutInput, options?: RequestOptions): Promise<CreatedBaleCheckout> {
    return this.client.post<CreatedBaleCheckout>('/listings/bale-checkouts', input, options)
  }

  /**
   * A checkout of bale orders with each order's share of the total. Pay it with a payment session whose source
   * is `{ type: 'checkout', id }`.
   *
   * Auth: the buyer. Errors: 401 unauthorized; 404 not_found.
   */
  async baleCheckout(id: string, options?: RequestOptions): Promise<{ checkout: BaleCheckout }> {
    return this.client.get<{ checkout: BaleCheckout }>(`/listings/bale-checkouts/${encodeURIComponent(id)}`, undefined, options)
  }

  /**
   * Cancel a checkout that has no payment in flight: its orders are cancelled, their delivery quotes given back, and
   * the cart lines stay. Cancelling again is harmless.
   *
   * Auth: the buyer. Errors: 401 unauthorized; 404 not_found; 409 checkout_payment_in_progress, checkout_not_cancellable.
   */
  async cancelBaleCheckout(id: string, options?: RequestOptions): Promise<{ checkout: BaleCheckout }> {
    return this.client.post<{ checkout: BaleCheckout }>(`/listings/bale-checkouts/${encodeURIComponent(id)}/cancel`, {}, options)
  }

  // ── Requests for quotes ──

  /**
   * Ask for quotes on bales (buyer). With `bale_id` the bale's wholesaler is asked; with `category_id` (a node of
   * the bale tree, optionally with a `grade`) up to 5 wholesalers stocking it are asked, never the caller's own
   * stores. A request is open for 7 days; a caller may have 5 open at once.
   *
   * Auth: signed in.
   * Errors: 400 invalid_input, invalid_needed_by, county_unknown (the address's county is not known), bale_unavailable,
   * own_bale, variant_unavailable, variant_required (kg on a bale with several variants); 401 unauthorized;
   * 404 address_not_found, category_not_found; 409 too_many_requests, buyer_profile_required (an estimated value of
   * `BALE_BUYER_PROFILE_FROM_KES` or more without a business buyer profile; with `from_minor`); 422 no_wholesalers.
   */
  async requestQuotes(input: CreateBaleQuoteRequestInput, options?: RequestOptions): Promise<BaleQuoteRequest> {
    return this.client.post<BaleQuoteRequest>('/listings/bale-requests', input, options)
  }

  /** The caller's quote requests, newest first, with counts. Auth: signed in. Errors: 401 unauthorized. */
  async myQuoteRequests(options?: RequestOptions): Promise<{ data: BaleQuoteRequest[] }> {
    return this.client.get<{ data: BaleQuoteRequest[] }>('/listings/bale-requests/mine', undefined, options)
  }

  /**
   * One of the caller's requests with its quotes (cheapest first) and the wholesalers asked.
   *
   * Auth: the buyer who asked. Errors: 401 unauthorized; 404 request_not_found.
   */
  async quoteRequest(id: string, options?: RequestOptions): Promise<BaleQuoteRequestDetail> {
    return this.client.get<BaleQuoteRequestDetail>(`/listings/bale-requests/${encodeURIComponent(id)}`, undefined, options)
  }

  /**
   * Cancel an open request; its live quotes end.
   *
   * Auth: the buyer who asked. Errors: 401 unauthorized; 404 request_not_found; 409 request_closed.
   */
  async cancelQuoteRequest(id: string, options?: RequestOptions): Promise<{ id: string; status: 'cancelled' }> {
    return this.client.post<{ id: string; status: 'cancelled' }>(`/listings/bale-requests/${encodeURIComponent(id)}/cancel`, {}, options)
  }

  /**
   * Check a quote can be ordered and get its terms. This places no order: place it with
   * `createBaleOrder({ bale_id, variant_id, qty, fulfillment, quote_id, ... })`, with a delivery quote for courier,
   * so the stock hold and payment work as for any bale order. `fulfillment` checks that the quote offers it.
   *
   * Auth: the buyer who asked. Errors: 400 invalid_input, fulfilment_not_offered; 401 unauthorized; 404 quote_not_found;
   * 409 quote_expired, quote_superseded, quote_taken, request_closed, not_enough_stock (with `available`).
   */
  async acceptQuote(quoteId: string, input?: { fulfillment?: BaleFulfillment }, options?: RequestOptions): Promise<BaleQuoteTerms> {
    return this.client.post<BaleQuoteTerms>(`/listings/bale-quotes/${encodeURIComponent(quoteId)}/accept`, input ?? {}, options)
  }

  /**
   * Requests sent to the caller's wholesale store. The buyer is shown by name, business name and county only.
   *
   * Auth: store team with `store:orders.read` (name the store with `forWholesaleStore` when on several teams).
   * Errors: 400 invalid_input, no_store, store_required; 401 unauthorized; 403 store_forbidden.
   */
  async quoteRequestsForStore(params?: StoreBaleQuoteRequestsParams, options?: RequestOptions): Promise<{ data: StoreBaleQuoteRequest[]; limit: number; offset: number }> {
    return this.client.get<{ data: StoreBaleQuoteRequest[]; limit: number; offset: number }>(
      '/listings/wholesale/requests',
      params as unknown as Record<string, string | number | boolean | undefined>,
      options,
    )
  }

  /**
   * Quote on a request, for one of the store's own live bale variants. A new quote replaces the store's earlier one.
   *
   * Auth: store team with `store:orders.fulfil`.
   * Errors: 400 invalid_input, invalid_validity (24 to 168 hours), variant_unavailable, below_minimum, no_store,
   * store_required; 401 unauthorized; 403 store_forbidden, step_up_required; 404 request_not_found (also for a request
   * not sent to this store); 409 request_closed, not_enough_stock; 422 quote_mismatch (not the bale or category asked
   * for), above_listing_price (with `listing_minor`; send `allow_above_listing` to quote higher).
   */
  async sendQuote(requestId: string, input: SendBaleQuoteInput, options?: RequestOptions): Promise<BaleQuote> {
    return this.client.post<BaleQuote>(`/listings/wholesale/requests/${encodeURIComponent(requestId)}/quote`, input, options)
  }

  /**
   * Decline a request, with an optional note to the buyer. Takes back the store's live quote on it.
   *
   * Auth: store team with `store:orders.fulfil`.
   * Errors: 400 invalid_input; 401 unauthorized; 403 store_forbidden, step_up_required; 404 request_not_found; 409 request_closed.
   */
  async declineQuoteRequest(requestId: string, input?: { note?: string }, options?: RequestOptions): Promise<{ id: string; target_status: 'declined' }> {
    return this.client.post<{ id: string; target_status: 'declined' }>(`/listings/wholesale/requests/${encodeURIComponent(requestId)}/decline`, input ?? {}, options)
  }

  // ── Counter-offers ──
  // One per side (buyer and wholesaler), per request and wholesaler, each open 24 hours. An accepted counter becomes the
  // store's live quote at that price: order from it with `createBaleOrder({ quote_id })`. Each change is a line in the
  // request's thread. Answering a counter that is not open: 409 counter_answered, counter_expired or quote_not_live.

  /**
   * Counter a live quote with a lower price (buyer, once per wholesaler).
   *
   * Errors: 400 invalid_input; 404 quote_not_found; 409 request_closed, quote_not_live, counter_used; 422 counter_not_below_quote.
   */
  async counterQuote(quoteId: string, input: BaleQuoteCounterInput, options?: RequestOptions): Promise<BaleQuoteCounter> {
    return this.client.post<BaleQuoteCounter>(`/listings/bale-quotes/${encodeURIComponent(quoteId)}/counter`, input, options)
  }

  /** Accept the wholesaler's counter-offer (buyer): it becomes the live quote. Errors: 404 counter_not_found; 409 as above. */
  async acceptCounter(counterId: string, options?: RequestOptions): Promise<AcceptedBaleQuoteCounter> {
    return this.client.post<AcceptedBaleQuoteCounter>(`/listings/bale-counters/${encodeURIComponent(counterId)}/accept`, {}, options)
  }

  /** Decline the wholesaler's counter-offer (buyer): the quote stands. Errors: 404 counter_not_found; 409 as above. */
  async declineCounter(counterId: string, options?: RequestOptions): Promise<{ counter: BaleQuoteCounter }> {
    return this.client.post<{ counter: BaleQuoteCounter }>(`/listings/bale-counters/${encodeURIComponent(counterId)}/decline`, {}, options)
  }

  /**
   * Accept a buyer's counter-offer (store team with `store:orders.fulfil`): it becomes the store's live quote.
   * Errors: 403 store_forbidden; 404 counter_not_found; 409 as above.
   */
  async acceptBuyerCounter(counterId: string, options?: RequestOptions): Promise<AcceptedBaleQuoteCounter> {
    return this.client.post<AcceptedBaleQuoteCounter>(`/listings/wholesale/counters/${encodeURIComponent(counterId)}/accept`, {}, options)
  }

  /** Decline a buyer's counter-offer, with an optional note (store team): the quote stands. */
  async declineBuyerCounter(counterId: string, input?: { note?: string }, options?: RequestOptions): Promise<{ counter: BaleQuoteCounter }> {
    return this.client.post<{ counter: BaleQuoteCounter }>(`/listings/wholesale/counters/${encodeURIComponent(counterId)}/decline`, input ?? {}, options)
  }

  /**
   * Answer a buyer's counter-offer with the store's own (once), between the buyer's price and the quote.
   * Errors: 409 counter_used and as above; 422 counter_not_above_offer, counter_not_below_quote.
   */
  async counterBuyerCounter(counterId: string, input: BaleQuoteCounterInput, options?: RequestOptions): Promise<BaleQuoteCounter> {
    return this.client.post<BaleQuoteCounter>(`/listings/wholesale/counters/${encodeURIComponent(counterId)}/counter`, input, options)
  }

  // ── Request threads ──
  // One private thread per quote request and wholesale store, between the buyer who asked and that store. The buyer reads
  // them as themselves; a wholesale store's team reads its own with `wholesale_store_id` (a store never sees another store's
  // thread or price, and sees the buyer as a shop name and a county). Quotes, declines, the end of a request and the order
  // placed from a quote are lines in the thread (`kind: 'quote_card' | 'system'`). A thread is read-only once its store is
  // closed out of the request (`409 thread_closed` on send).

  /**
   * The caller's request threads, newest activity first, with the unread total. Buyer by default.
   *
   * Auth: signed in; with `wholesale_store_id`, the store's owner or a member whose role answers messages.
   * Errors: 400 invalid_input (a filter or `q` over 64 characters); 401 unauthorized; 404 conversation_not_found (a store the caller may not answer for).
   */
  async listRequestThreads(params: ListQuoteThreadsParams = {}, options?: RequestOptions): Promise<QuoteThreadPage> {
    const { wholesale_store_id, ...query } = params
    const value = await this.client.get<unknown>(requestThreadsBase(wholesale_store_id), compact(query), options)
    return unwrapV2<QuoteThreadPage>(value, (data) => Array.isArray((data as QuoteThreadPage).items))
  }

  /** One request thread, with its request, its store, the buyer as the store sees them, and the caller's unread count. 404 thread_not_found. */
  async getRequestThread(threadId: string, side: QuoteThreadSide = {}, options?: RequestOptions): Promise<QuoteThread> {
    const value = await this.client.get<unknown>(`${requestThreadsBase(side.wholesale_store_id)}/${encodeURIComponent(threadId)}`, undefined, options)
    return unwrapV2<{ thread: QuoteThread }>(value, (data) => typeof (data as { thread?: { id?: unknown } }).thread?.id === 'string').thread
  }

  /**
   * The thread's lines in order: people's messages, quote cards (`quote` is the quote as it stands now), system lines
   * (`event_type`, `event_payload`) and bale cards. Newest page by default; page back with `before` and forward with `after`.
   */
  async listRequestMessages(threadId: string, params: ListQuoteThreadMessagesParams = {}, options?: RequestOptions): Promise<QuoteThreadTimelinePage> {
    const { wholesale_store_id, ...query } = params
    const value = await this.client.get<unknown>(`${requestThreadsBase(wholesale_store_id)}/${encodeURIComponent(threadId)}/messages`, compact(query), options)
    return unwrapV2<QuoteThreadTimelinePage>(value, (data) => Array.isArray((data as QuoteThreadTimelinePage).items))
  }

  /**
   * Write in a request thread. `idempotencyKey` makes a retry one message (the same key with another body is `409 idempotency_conflict`).
   * `bale_id` asks about one of the store's bales.
   *
   * Errors: 400 invalid_input (empty or over 2,000 characters, a `bale_id` that is not the store's); 404 thread_not_found, message_not_found;
   * 409 thread_closed (the request ended or another quote was chosen), idempotency_conflict; 429 rate_limited.
   */
  async sendRequestMessage(threadId: string, input: SendQuoteThreadMessageInput, idempotencyKey: string, options?: RequestOptions): Promise<SendQuoteThreadMessageResult> {
    if (!idempotencyKey.trim()) throw new TypeError('idempotencyKey is required.')
    const { wholesale_store_id, ...body } = input
    const value = await this.client.post<unknown>(
      `${requestThreadsBase(wholesale_store_id)}/${encodeURIComponent(threadId)}/messages`,
      body,
      { ...options, headers: { ...options?.headers, 'Idempotency-Key': idempotencyKey } },
    )
    return unwrapV2<SendQuoteThreadMessageResult>(value, (data) => typeof (data as SendQuoteThreadMessageResult).message?.id === 'string')
  }

  /** Mark the thread read up to one of its lines. The cursor only moves forward (`changed: false` otherwise). 404 timeline_item_not_found. */
  async markRequestThreadRead(threadId: string, timelineItemId: string, side: QuoteThreadSide = {}, options?: RequestOptions): Promise<QuoteThreadReadCursor> {
    const value = await this.client.put<unknown>(
      `${requestThreadsBase(side.wholesale_store_id)}/${encodeURIComponent(threadId)}/read-cursor`,
      { timeline_item_id: timelineItemId },
      options,
    )
    return unwrapV2<QuoteThreadReadCursor>(value, (data) => typeof (data as QuoteThreadReadCursor).thread_id === 'string')
  }

  // ── Earnings ──

  /**
   * The store's bale payouts, newest first, and their totals. `store:earnings.read`.
   *
   * Errors: 400 no_store, store_required; 403 store_forbidden.
   */
  async getEarnings(options?: RequestOptions): Promise<WholesaleEarnings> {
    return this.client.get<WholesaleEarnings>('/listings/wholesale/earnings', undefined, options)
  }

  // ── Team ──
  // The wholesale store's team, as `stores` has for retail shops (same rules and errors).

  /** Every wholesale store the caller works in, with their role and its permissions. */
  async myStores(options?: RequestOptions): Promise<{ data: MyWholesaleStore[] }> {
    return this.client.get<{ data: MyWholesaleStore[] }>('/listings/wholesale/my-stores', undefined, options)
  }

  /** The store's members, and the roles the caller may give. `store:members.manage`. */
  async getMembers(storeId: string, options?: RequestOptions): Promise<StoreMembers> {
    return this.client.get<StoreMembers>(`${this.teamPath(storeId)}/members`, undefined, options)
  }

  /** Change a member's role. Needs a second factor used in the last 10 minutes. */
  async changeMemberRole(storeId: string, memberId: string, role: InvitableStoreRole, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.patch<{ ok: true }>(`${this.teamPath(storeId)}/members/${encodeURIComponent(memberId)}`, { role }, options)
  }

  /** Remove a member. Needs a recent second factor. */
  async removeMember(storeId: string, memberId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`${this.teamPath(storeId)}/members/${encodeURIComponent(memberId)}`, undefined, options)
  }

  /**
   * Leave the store's team. The owner cannot leave their own store. Audited as `member.left`; needs no second factor.
   *
   * Errors: 404 member_not_found; 409 owner_cannot_leave.
   */
  async leave(storeId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`${this.teamPath(storeId)}/leave`, undefined, options)
  }

  /** Invite someone by email address or Kenyan phone number. Needs a recent second factor. */
  async invite(storeId: string, input: InviteToStoreInput, options?: RequestOptions): Promise<InviteToStoreResult> {
    return this.client.post<InviteToStoreResult>(`${this.teamPath(storeId)}/invitations`, input, options)
  }

  /** The store's open invitations, newest first. `store:members.manage`. */
  async getInvitations(storeId: string, options?: RequestOptions): Promise<{ data: StoreInvitationListItem[] }> {
    return this.client.get<{ data: StoreInvitationListItem[] }>(`${this.teamPath(storeId)}/invitations`, undefined, options)
  }

  /** Revoke an open invitation. Needs a recent second factor. */
  async revokeInvitation(storeId: string, invitationId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`${this.teamPath(storeId)}/invitations/${encodeURIComponent(invitationId)}`, undefined, options)
  }

  /**
   * The store's audit log, newest first. `store:audit.read`.
   *
   * Page by `cursor` (the `next_cursor` of the page before) and `limit` (1 to 50, default 50), and narrow it with `actor_id`
   * (a member) and `action` (a kind of change from `getAuditActions`). A page number still works for older callers.
   *
   * Errors: 403 store_forbidden; 404 not_found; 400 invalid_cursor.
   */
  async getAuditLog(storeId: string, params?: StoreAuditParams, options?: RequestOptions): Promise<StoreAuditPage> {
    return this.client.get<StoreAuditPage>(`${this.teamPath(storeId)}/audit`, auditQuery(params), options)
  }

  /**
   * The kinds of change in this store's audit log, each with its label, for a filter list. `store:audit.read`.
   *
   * Errors: 403 store_forbidden; 404 not_found.
   */
  async getAuditActions(storeId: string, options?: RequestOptions): Promise<{ data: StoreAuditAction[] }> {
    return this.client.get<{ data: StoreAuditAction[] }>(`${this.teamPath(storeId)}/audit/actions`, undefined, options)
  }

  private teamPath(storeId: string): string {
    return `/listings/wholesale/stores/${encodeURIComponent(storeId)}`
  }

  // ── Analytics ──

  /**
   * Get performance analytics for the current user's wholesale store (bale_seller only).
   *
   * The wholesale store is resolved server-side from the session, so no store id is passed — the
   * same way `getWholesaleStore`, `myBales`, and `incomingBaleOrders` work.
   *
   * @param period - Optional granularity; defaults to the server's default window
   * @returns Revenue series, order breakdown, top bales, and totals
   * @throws {APIError} On network or server errors
   *
   * @example
   * ```typescript
   * const analytics = await sdk.wholesale.getAnalytics('weekly')
   * ```
   */
  async getAnalytics(period?: 'daily' | 'weekly' | 'monthly', options?: RequestOptions): Promise<WholesaleAnalytics> {
    return this.client.get<WholesaleAnalytics>('/listings/wholesale/analytics', period ? { period } : undefined, options)
  }
}
