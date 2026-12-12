import { APIClient } from '../client'
import type {
  WholesaleStore, WholesaleDepot, Bale, BaleDetail, BaleFeedItem, BaleStatus,
  CreateBaleInput, UpdateBaleInput, SetBaleVariantsInput, UpdateBaleVariantsInput, BaleOptionValueImageResult,
  CategoryTreeNode, CategoryAttributes, SaveWholesaleStoreInput, WholesalePlacements, WholesaleForYou, BusinessBuyerProfile, SaveBusinessBuyerInput, RestockList, AddDepotInput, DepotRegion, BaleDeliveryQuoteInput, BaleDeliveryQuotes, WholesaleFeedParams,
  BaleOrder, BaleOrderEvent, BaleOrderStatus, CreateBaleOrderInput, CreatedBaleOrder,
  BaleImageUploadResult, WholesaleAnalytics, PresignImageResponse, BaleOrderAction, MyWholesaleStore, WholesaleEarnings,
  StoreMembers, InvitableStoreRole, InviteToStoreInput, InviteToStoreResult, StoreInvitationListItem, StoreAuditPage,
  BaleQuoteRequest, BaleQuoteRequestDetail, BaleQuoteTerms, BaleQuote, CreateBaleQuoteRequestInput, StoreBaleQuoteRequest,
  StoreBaleQuoteRequestsParams, SendBaleQuoteInput, BaleFulfillment,
  RequestOptions,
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
   * Set the county a depot dispatches from, or clear it with `null`. The depot must belong to the
   * caller's wholesale store.
   *
   * Auth: store team with `store:settings.manage`.
   * Errors: 400 invalid_input (body is not `{ region_id }`); 400 invalid_region; 401 unauthorized; 403 forbidden;
   * 404 depot_not_found.
   */
  async updateDepot(id: string, input: { region_id: string | null }, options?: RequestOptions): Promise<DepotRegion> {
    return this.client.patch<DepotRegion>(`/listings/wholesale/store/depots/${id}`, input, options)
  }

  /** Remove a depot. */
  async removeDepot(id: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/wholesale/store/depots/${id}`, undefined, options)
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

  /** Get all bales for the current user's wholesale store. */
  async myBales(options?: RequestOptions): Promise<{ data: Bale[] }> {
    return this.client.get<{ data: Bale[] }>('/listings/wholesale/mine/bales', undefined, options)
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
   * `BALE_BUYER_PROFILE_FROM_KES` or more without a business buyer profile; with `from_kes`).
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
   * `BALE_BUYER_PROFILE_FROM_KES` or more without a business buyer profile; with `from_kes`); 422 no_wholesalers.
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
   * for), above_listing_price (with `listing_kes`; send `allow_above_listing` to quote higher).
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

  /** Leave the store's team. The owner cannot leave their own store. */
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

  /** The store's audit log, newest first, 50 a page. `store:audit.read`. */
  async getAuditLog(storeId: string, params?: { page?: number }, options?: RequestOptions): Promise<StoreAuditPage> {
    return this.client.get<StoreAuditPage>(`${this.teamPath(storeId)}/audit`, params, options)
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
