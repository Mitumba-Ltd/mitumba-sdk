import { APIClient, APIError } from '../client'
import { auditQuery } from './store-audit'
import type {
  ShopDirectoryPage,
  ShopDirectoryParams,
  FollowSettings,
  BulkUpdateListingsInput,
  BulkUpdateListingsResult,
  AcceptStoreInvitationResult,
  AddPayoutDestinationInput,
  CreateStoreInput,
  FollowedStore,
  RecentCategory,
  InventoryPage,
  StoreAway,
  InventoryParams,
  InvitableStoreRole,
  InviteToStoreInput,
  InviteToStoreResult,
  Listing,
  StoreSectionPage,
  StoreSections,
  MyShop, ShopHistory,
  PayoutDestinations,
  PayoutDestinationsState,
  ReceivedStoreInvitation,
  RequestOptions,
  SectionCounts,
  ShopOverview,
  SellerVerification,
  ShopKind,
  RequestStoreLimitInput,
  SavedReply,
  SavedReplyInput,
  ShopEarnings,
  ShopPayout,
  ShopPayoutEntriesPage,
  ShopPayoutEntriesParams,
  Store,
  StoreAnalytics,
  StoreAuditPage, StoreAuditParams, StoreAuditAction,
  StoreInvitationListItem,
  StoreLimitState,
  StoreMembers,
  StoreMembershipFields,
  StoreSettings,
  StoreShareCard,
  StoreStats,
  UpdateStoreInput,
} from '../types'

/** A shop's saved replies: `sdk.stores.savedReplies`. Every method needs `store:messages.reply`. */
export class SavedRepliesModule {
  constructor(private readonly client: APIClient) {}

  /**
   * The shop's saved replies, ordered by `position`.
   *
   * Errors: 403 forbidden; 404 not_found.
   */
  async list(storeId: string, options?: RequestOptions): Promise<{ data: SavedReply[] }> {
    return this.client.get<{ data: SavedReply[] }>(this.path(storeId), undefined, options)
  }

  /**
   * Add a reply at the end of the list. A shop keeps at most 50.
   *
   * Errors: 400 invalid_input; 403 forbidden; 404 not_found; 409 limit_reached.
   */
  async create(storeId: string, input: SavedReplyInput, options?: RequestOptions): Promise<SavedReply> {
    return this.client.post<SavedReply>(this.path(storeId), input, options)
  }

  /**
   * Change a reply's title, its text or both.
   *
   * Errors: 400 invalid_input; 403 forbidden; 404 not_found.
   */
  async update(storeId: string, replyId: string, input: Partial<SavedReplyInput>, options?: RequestOptions): Promise<SavedReply> {
    return this.client.patch<SavedReply>(`${this.path(storeId)}/${encodeURIComponent(replyId)}`, input, options)
  }

  /**
   * Delete a reply. The ones after it move up.
   *
   * Errors: 403 forbidden; 404 not_found.
   */
  async remove(storeId: string, replyId: string, options?: RequestOptions): Promise<void> {
    return this.client.delete<void>(`${this.path(storeId)}/${encodeURIComponent(replyId)}`, undefined, options)
  }

  /**
   * Put the replies in a new order. `replyIds` holds every reply id of the shop once. Answers the full list.
   *
   * Errors: 400 invalid_input (ids missing, repeated or unknown); 403 forbidden; 404 not_found.
   */
  async reorder(storeId: string, replyIds: string[], options?: RequestOptions): Promise<{ data: SavedReply[] }> {
    return this.client.put<{ data: SavedReply[] }>(`${this.path(storeId)}/order`, { replyIds }, options)
  }

  /**
   * Count one use of a reply (it was chosen to fill the reply box).
   *
   * Errors: 403 forbidden; 404 not_found.
   */
  async recordUse(storeId: string, replyId: string, options?: RequestOptions): Promise<void> {
    return this.client.post<void>(`${this.path(storeId)}/${encodeURIComponent(replyId)}/uses`, undefined, options)
  }

  private path(storeId: string): string {
    return `/listings/stores/${encodeURIComponent(storeId)}/saved-replies`
  }
}

export class StoresModule {
  /** The shop's saved replies for its inbox. */
  public readonly savedReplies: SavedRepliesModule

  constructor(private readonly client: APIClient) {
    this.savedReplies = new SavedRepliesModule(client)
  }

  /**
   * The shop directory: shops of a market, with a name search, a city filter, a sort and paging. Public. The answer also carries
   * the market's cities with their shop counts, for city chips.
   */
  async list(params?: ShopDirectoryParams, options?: RequestOptions): Promise<ShopDirectoryPage> {
    return this.client.get<ShopDirectoryPage>('/listings/stores', params as unknown as Record<string, string | number | undefined>, options)
  }

  /**
   * Get a store by its URL slug.
   */
  async getBySlug(slug: string, options?: RequestOptions): Promise<Store> {
    return this.client.get<Store>(`/listings/stores/${slug}`, undefined, options)
  }

  /**
   * Follow a store.
   */
  async follow(storeId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/listings/stores/${storeId}/follow`, undefined, options)
  }

  /**
   * Unfollow a store.
   */
  async unfollow(storeId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/stores/${storeId}/follow`, undefined, options)
  }

  /**
   * Get paginated listings for a specific store.
   */
  async getListings(storeId: string, page?: number, options?: RequestOptions): Promise<{ data: Listing[] }> {
    return this.client.get<{ data: Listing[] }>(
      `/listings/stores/${storeId}/listings`,
      page !== undefined ? { page } : undefined,
      options
    )
  }

  /**
   * A shop's items in sections from the category tree (public): `new` first, then its categories, biggest first.
   *
   * @throws {APIError} `404 not_found` (no such shop).
   */
  async getSections(storeId: string, options?: RequestOptions): Promise<StoreSections> {
    return this.client.get<StoreSections>(`/listings/stores/${encodeURIComponent(storeId)}/sections`, undefined, options)
  }

  /**
   * One section of a shop's items in pages of 24 ("See all"). `key` is `new` or a section's category id.
   *
   * @throws {APIError} `404 not_found` (no such shop, or no pieces in that section); `400 invalid_input`.
   */
  async getSection(storeId: string, key: string, page?: number, options?: RequestOptions): Promise<StoreSectionPage> {
    return this.client.get<StoreSectionPage>(
      `/listings/stores/${encodeURIComponent(storeId)}/sections`,
      { section: key, ...(page !== undefined ? { page } : {}) },
      options
    )
  }

  /**
   * The shops the authenticated user works in, owned or joined, each with their role in it and the
   * permissions it grants. Show only the actions those permissions allow.
   */
  async getMyStores(options?: RequestOptions): Promise<{ data: Array<Store & StoreMembershipFields> }> {
    return this.client.get<{ data: Array<Store & StoreMembershipFields> }>('/listings/stores/mine', undefined, options)
  }

  /**
   * Every shop the authenticated user works in, retail shops first and then wholesale stores, in one call. Each row
   * has its `kind`, the caller's role and permissions, and what waits in it (`figures`). Use it for a shop switcher;
   * `getMyStores` and `wholesale.myStores` answer the full rows of each kind.
   */
  async getMyShops(options?: RequestOptions): Promise<{ data: MyShop[] }> {
    return this.client.get<{ data: MyShop[] }>('/listings/shops/mine', undefined, options)
  }

  /**
   * What waits in each section of one shop, in a single cheap call for the All sections hub and the dock: orders by
   * who holds them, unread threads, drafts, quotes to answer and collections today. `kind` is the mode the app is in.
   * The answer may be reused for 15 seconds.
   *
   * Errors: 400 invalid_input (another kind); 404 not_found (a shop the caller does not work in).
   */
  async getSectionCounts(kind: ShopKind, storeId: string, options?: RequestOptions): Promise<SectionCounts> {
    return this.client.get<SectionCounts>(`/listings/shops/${kind}/${encodeURIComponent(storeId)}/counts`, undefined, options)
  }

  /**
   * The Overview of one shop in one cheap read: sales and views of this week and this month against the same stretch before,
   * the last seven days as a series, whether the caller is on the team without owning the shop, and how many people are on it.
   * A figure the caller's role may not read is null (see `ShopOverview`). The answer may be reused for 15 seconds.
   *
   * Errors: 400 invalid_input (another kind); 404 not_found (a shop the caller does not work in).
   */
  async getOverview(kind: ShopKind, storeId: string, options?: RequestOptions): Promise<ShopOverview> {
    return this.client.get<ShopOverview>(`/listings/shops/${kind}/${encodeURIComponent(storeId)}/overview`, undefined, options)
  }

  /**
   * Get stores the authenticated user follows, each with `new_count` and its `follow_settings`. Reading the page is opening
   * it: each listed shop's new-pieces count starts again from now. Pass `peek: true` to read the counts without that (a badge).
   */
  async getFollowing(params?: { page?: number; peek?: boolean }, options?: RequestOptions): Promise<{ data: FollowedStore[]; page: number; page_size: number }> {
    const query = { ...(params?.page !== undefined ? { page: params.page } : {}), ...(params?.peek ? { peek: 1 } : {}) }
    return this.client.get<{ data: FollowedStore[]; page: number; page_size: number }>('/listings/stores/following', query, options)
  }

  /** The alerts the caller takes from a shop they follow. Errors: 401 unauthorized; 404 not_following. */
  async getFollowSettings(storeId: string, options?: RequestOptions): Promise<FollowSettings & { store_id: string }> {
    return this.client.get<FollowSettings & { store_id: string }>(`/listings/stores/${encodeURIComponent(storeId)}/follow-settings`, undefined, options)
  }

  /** Change some of the alerts the caller takes from a shop they follow. Errors: 400 invalid_input (none given); 401; 404 not_following. */
  async updateFollowSettings(storeId: string, input: Partial<FollowSettings>, options?: RequestOptions): Promise<FollowSettings & { store_id: string }> {
    return this.client.put<FollowSettings & { store_id: string }>(`/listings/stores/${encodeURIComponent(storeId)}/follow-settings`, input, options)
  }

  /**
   * Create a new store.
   */
  async create(input: CreateStoreInput, options?: RequestOptions): Promise<{ id: string; slug: string }> {
    return this.client.post<{ id: string; slug: string }>('/listings/stores', input, options)
  }

  /**
   * Update a store's details.
   */
  async update(storeId: string, input: UpdateStoreInput, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.put<{ ok: true }>(`/listings/stores/${storeId}`, input, options)
  }

  /**
   * Get store statistics.
   */
  async getStats(storeId: string, options?: RequestOptions): Promise<StoreStats> {
    return this.client.get<StoreStats>(`/listings/stores/${storeId}/stats`, undefined, options)
  }

  /** Where the shop owner's identity verification stands. Owner only (403 otherwise). */
  async getVerification(storeId: string, options?: RequestOptions): Promise<SellerVerification> {
    return this.client.get<SellerVerification>(`/listings/stores/${storeId}/verification`, undefined, options)
  }

  /**
   * Submit an identity document for review: upload it first with `documents.upload` (purpose
   * `identity_document`, this store). Owner only. 400 `invalid_document` for any other document,
   * 409 `already_verified` or `no_seller_profile`.
   */
  async submitVerification(storeId: string, documentId: string, options?: RequestOptions): Promise<SellerVerification> {
    return this.client.post<SellerVerification>(`/listings/stores/${storeId}/verification`, { document_id: documentId }, options)
  }

  /**
   * Get store settings.
   */
  async getSettings(storeId: string, options?: RequestOptions): Promise<StoreSettings> {
    return this.client.get<StoreSettings>(`/listings/stores/${storeId}/settings`, undefined, options)
  }

  /**
   * Update store settings (partial).
   */
  async updateSettings(storeId: string, input: Partial<StoreSettings>, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.put<{ ok: true }>(`/listings/stores/${storeId}/settings`, input, options)
  }

  /**
   * Get the shop's performance for a period (default `daily`): views, paid orders, proceeds,
   * conversion, top pieces and buyer counties. Needs `store:analytics.read`.
   */
  async getAnalytics(storeId: string, period?: 'daily' | 'weekly' | 'monthly', options?: RequestOptions): Promise<StoreAnalytics> {
    return this.client.get<StoreAnalytics>(
      `/listings/stores/${storeId}/analytics`,
      period ? { period } : undefined,
      options
    )
  }

  /**
   * Upload a store logo image.
   */
  async uploadLogo(storeId: string, file: Blob, options?: RequestOptions): Promise<{ url: string }> {
    const formData = new FormData()
    formData.append('file', file)
    return this.client.post<{ url: string }>(`/listings/stores/${storeId}/logo`, formData, options)
  }

  /**
   * Upload a store banner image.
   */
  async uploadBanner(storeId: string, file: Blob, options?: RequestOptions): Promise<{ url: string }> {
    const formData = new FormData()
    formData.append('file', file)
    return this.client.post<{ url: string }>(`/listings/stores/${storeId}/banner`, formData, options)
  }

  /**
   * Upload a store share card: a PNG or JPEG of exactly 1200 x 630 pixels, at most 600 KB, drawn from
   * the facts named by `fingerprint` (`share_card.current_fingerprint` from `getMyStores`).
   * Refused with 409 `share_card_stale` (and the `current_fingerprint`) when the store changed since.
   */
  async uploadShareCard(storeId: string, file: Blob, fingerprint: string, options?: RequestOptions): Promise<StoreShareCard> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('fingerprint', fingerprint)
    return this.client.put<StoreShareCard>(`/listings/stores/${storeId}/share-card`, formData, options)
  }

  /**
   * Delete a store. Blocked if active orders, pending payouts, or open disputes exist.
   */
  async delete(storeId: string, options?: RequestOptions): Promise<{ ok: true } | { blocked: true; reasons: string[] }> {
    return this.client.delete<{ ok: true } | { blocked: true; reasons: string[] }>(`/listings/stores/${storeId}`, undefined, options)
  }

  /**
   * A shop's earnings: per currency, what is in escrow, on hold, awaiting approval, approved,
   * sending, sent, failed or a test, in minor units. The owner, or a team member who may read
   * earnings.
   *
   * Errors: 403 forbidden (a member whose role does not include earnings); 404 not_found.
   */
  async getEarnings(storeId: string, options?: RequestOptions): Promise<ShopEarnings> {
    return this.client.get<ShopEarnings>(`/orders/stores/${encodeURIComponent(storeId)}/earnings`, undefined, options)
  }

  /**
   * Each paid order's entitlement, newest first, 20 per page, optionally of one state.
   *
   * Errors: 400 invalid_input (unknown state); 403 forbidden; 404 not_found.
   */
  async getEarningsEntries(storeId: string, params?: ShopPayoutEntriesParams, options?: RequestOptions): Promise<ShopPayoutEntriesPage> {
    return this.client.get<ShopPayoutEntriesPage>(
      `/orders/stores/${encodeURIComponent(storeId)}/earnings/entries`,
      params as Record<string, string | number | boolean | undefined> | undefined,
      options,
    )
  }

  /**
   * One payout of the shop, with the settlement lines that explain it.
   *
   * Errors: 403 forbidden; 404 not_found.
   */
  async getPayout(storeId: string, payoutId: string, options?: RequestOptions): Promise<ShopPayout> {
    return this.client.get<ShopPayout>(
      `/orders/stores/${encodeURIComponent(storeId)}/payouts/${encodeURIComponent(payoutId)}`,
      undefined,
      options,
    )
  }

  /**
   * Where the shop is paid: its destinations, masked, with the methods and banks on offer. The
   * owner, or a team member who may read earnings.
   *
   * Errors: 403 store_forbidden.
   */
  async getPayoutDestinations(storeId: string, options?: RequestOptions): Promise<PayoutDestinations> {
    return this.client.get<PayoutDestinations>(`/listings/stores/${encodeURIComponent(storeId)}/payout-destinations`, undefined, options)
  }

  /**
   * Owner: add a payout destination. The shop's first applies at once; every later one, and a change
   * of default, 48 hours later. Needs a second factor used in the last 10 minutes.
   *
   * Errors: 400 invalid_input, or a `PayoutDestinationRejection` with `field`; 403 store_forbidden,
   * step_up_required; 409 method_unavailable, destination_exists, too_many_destinations.
   */
  async addPayoutDestination(storeId: string, input: AddPayoutDestinationInput, options?: RequestOptions): Promise<PayoutDestinationsState> {
    return this.client.post<PayoutDestinationsState>(`/listings/stores/${encodeURIComponent(storeId)}/payout-destinations`, input, options)
  }

  /**
   * Owner: make a destination the default, 48 hours from now. Choosing the current default again
   * cancels any pending change. Needs a recent second factor.
   *
   * Errors: 403 store_forbidden, step_up_required; 404 not_found.
   */
  async setDefaultPayoutDestination(storeId: string, destinationId: string, options?: RequestOptions): Promise<PayoutDestinationsState> {
    return this.client.post<PayoutDestinationsState>(this.destinationPath(storeId, destinationId, '/default'), undefined, options)
  }

  /**
   * Owner: cancel a pending change of default to this destination. Needs a recent second factor.
   *
   * Errors: 403 store_forbidden, step_up_required; 404 not_found; 409 no_pending_default.
   */
  async cancelPendingDefault(storeId: string, destinationId: string, options?: RequestOptions): Promise<PayoutDestinationsState> {
    return this.client.delete<PayoutDestinationsState>(this.destinationPath(storeId, destinationId, '/default'), undefined, options)
  }

  /**
   * Owner: remove a destination, or cancel one still cooling off. The current default cannot be
   * removed: make another destination the default first, and remove this one once that applies.
   * Needs a recent second factor.
   *
   * Errors: 403 store_forbidden, step_up_required; 404 not_found; 409 default_destination.
   */
  async removePayoutDestination(storeId: string, destinationId: string, options?: RequestOptions): Promise<PayoutDestinationsState> {
    return this.client.delete<PayoutDestinationsState>(this.destinationPath(storeId, destinationId, ''), undefined, options)
  }

  private destinationPath(storeId: string, destinationId: string, suffix: string): string {
    return `/listings/stores/${encodeURIComponent(storeId)}/payout-destinations/${encodeURIComponent(destinationId)}${suffix}`
  }

  /**
   * The shop's whole stock for its team: drafts, live, sold and (by filter) removed pieces, most
   * recently changed first, 24 per page, with counts per status. `store:listings.read`. The public
   * store page (`getListings`) shows live pieces only.
   *
   * Errors: 400 invalid_input; 403 store_forbidden; 404 not_found.
   */
  async getInventory(storeId: string, params?: InventoryParams, options?: RequestOptions): Promise<InventoryPage> {
    return this.client.get<InventoryPage>(`/listings/stores/${encodeURIComponent(storeId)}/inventory`, params as Record<string, string | number | boolean | undefined> | undefined, options)
  }

  /**
   * Change the status and/or price of many pieces in one request. Each piece is decided on its own by the rules of
   * `listings.update` (price) and `listings.updateStatus` (status), so one refusal does not block the others: read
   * `results` (in the order sent; `error` names why a piece was refused). With both fields the price applies first.
   * `store:listings.manage`.
   *
   * With `percent` (and optionally `round_to`) every price changes by that percent, rounded to the market's step; each result
   * has `old_price` and `new_price`, and a piece that cannot be repriced is skipped with its code (`under_floor`, `over_maximum`,
   * `unpriced`, `unchanged`, `use_variants`, `listing_immutable`, `not_found`) while the rest go ahead.
   *
   * Errors: 400 invalid_input (a bad percent, `percent` with `price` or `status`, a `round_to` the market does not offer); 403 store_forbidden; 404 not_found.
   */
  async bulkUpdateListings(storeId: string, input: BulkUpdateListingsInput, options?: RequestOptions): Promise<BulkUpdateListingsResult> {
    return this.client.post<BulkUpdateListingsResult>(`/listings/stores/${encodeURIComponent(storeId)}/listings/bulk`, input, options)
  }

  /**
   * The shop's away state, and how many orders still need it. `store:settings.manage`.
   *
   * Errors: 403 store_forbidden; 404 not_found.
   */
  async getAway(storeId: string, options?: RequestOptions): Promise<StoreAway> {
    return this.client.get<StoreAway>(`/listings/stores/${encodeURIComponent(storeId)}/away`, undefined, options)
  }

  /**
   * Go away until `until` (an ISO date-time at most 30 days ahead). The shop takes no new orders
   * until then, and comes back by itself. Only with no open orders. `store:settings.manage`.
   *
   * Errors: 400 invalid_input, invalid_away_date; 403 store_forbidden; 404 not_found;
   * 409 store_has_open_orders (`body.open_orders`).
   */
  async setAway(storeId: string, until: string, options?: RequestOptions): Promise<StoreAway> {
    return this.client.put<StoreAway>(`/listings/stores/${encodeURIComponent(storeId)}/away`, { until }, options)
  }

  /** Come back before the return date. Nothing changes for a shop that is not away. `store:settings.manage`. */
  async returnFromAway(storeId: string, options?: RequestOptions): Promise<StoreAway> {
    return this.client.delete<StoreAway>(`/listings/stores/${encodeURIComponent(storeId)}/away`, undefined, options)
  }

  /**
   * The shops this account has left or closed: what the page for an account with no open shop says. Never an error for a
   * new account: it answers `was_on_team: false`, `last_left: null` and no closed shops.
   *
   * Errors: 401 unauthorized.
   */
  async getShopHistory(options?: RequestOptions): Promise<ShopHistory> {
    return this.client.get<ShopHistory>('/listings/shops/history', undefined, options)
  }

  // ── Team ──────────────────────────────────────────────────────────────────

  /**
   * The shop's members, and the roles the caller may give. `store:members.manage`.
   *
   * Errors: 403 store_forbidden; 404 not_found.
   */
  async getMembers(storeId: string, options?: RequestOptions): Promise<StoreMembers> {
    return this.client.get<StoreMembers>(`${this.storePath(storeId)}/members`, undefined, options)
  }

  /**
   * Change a member's role. The owner manages every role; a manager, the roles below manager.
   * Needs a second factor used in the last 10 minutes.
   *
   * Errors: 400 invalid_input; 403 store_forbidden, step_up_required, role_not_allowed; 404 member_not_found.
   */
  async changeMemberRole(storeId: string, memberId: string, role: InvitableStoreRole, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.patch<{ ok: true }>(`${this.storePath(storeId)}/members/${encodeURIComponent(memberId)}`, { role }, options)
  }

  /**
   * Remove a member. They lose access on their next request. Needs a recent second factor.
   *
   * Errors: 403 store_forbidden, step_up_required, role_not_allowed; 404 member_not_found.
   */
  async removeMember(storeId: string, memberId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`${this.storePath(storeId)}/members/${encodeURIComponent(memberId)}`, undefined, options)
  }

  /**
   * Leave a shop's team. The owner cannot leave their own shop.
   *
   * Errors: 404 member_not_found; 409 owner_cannot_leave.
   */
  async leave(storeId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`${this.storePath(storeId)}/leave`, undefined, options)
  }

  /**
   * Invite someone by email address or Kenyan phone number. The answer is the same whether or not an
   * account uses the address. Needs a recent second factor. The invitation lasts 7 days.
   *
   * Errors: 400 invalid_input, invalid_address; 403 store_forbidden, step_up_required, role_not_allowed;
   * 404 not_found; 409 too_many_invitations.
   */
  async invite(storeId: string, input: InviteToStoreInput, options?: RequestOptions): Promise<InviteToStoreResult> {
    return this.client.post<InviteToStoreResult>(`${this.storePath(storeId)}/invitations`, input, options)
  }

  /**
   * The shop's open invitations, newest first. `store:members.manage`.
   *
   * Errors: 403 store_forbidden; 404 not_found.
   */
  async getInvitations(storeId: string, options?: RequestOptions): Promise<{ data: StoreInvitationListItem[] }> {
    return this.client.get<{ data: StoreInvitationListItem[] }>(`${this.storePath(storeId)}/invitations`, undefined, options)
  }

  /**
   * Revoke an open invitation. Needs a recent second factor.
   *
   * Errors: 403 store_forbidden, step_up_required, role_not_allowed; 404 invitation_not_found.
   */
  async revokeInvitation(storeId: string, invitationId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`${this.storePath(storeId)}/invitations/${encodeURIComponent(invitationId)}`, undefined, options)
  }

  /** Invitations the caller received and can still answer, newest first. */
  async getReceivedInvitations(options?: RequestOptions): Promise<{ data: ReceivedStoreInvitation[] }> {
    return this.client.get<{ data: ReceivedStoreInvitation[] }>('/listings/store-invitations', undefined, options)
  }

  /**
   * Join a shop. Needs a verified phone number; the manager role also needs a recent second factor.
   *
   * Errors: 403 step_up_required; 404 invitation_not_found, not_found; 409 phone_not_verified,
   * membership_limit, already_member.
   */
  async acceptInvitation(invitationId: string, options?: RequestOptions): Promise<AcceptStoreInvitationResult> {
    return this.client.post<AcceptStoreInvitationResult>(`/listings/store-invitations/${encodeURIComponent(invitationId)}/accept`, undefined, options)
  }

  /**
   * Decline an invitation.
   *
   * Errors: 404 invitation_not_found.
   */
  async declineInvitation(invitationId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/listings/store-invitations/${encodeURIComponent(invitationId)}/decline`, undefined, options)
  }

  /**
   * The shop's audit log, newest first. `store:audit.read`.
   *
   * Page by `cursor` (the `next_cursor` of the page before) and `limit` (1 to 50, default 50), and narrow it with `actor_id`
   * (a member) and `action` (a kind of change from `getAuditActions`). A page number still works for older callers.
   *
   * Errors: 403 store_forbidden; 404 not_found; 400 invalid_cursor.
   */
  async getAuditLog(storeId: string, params?: StoreAuditParams, options?: RequestOptions): Promise<StoreAuditPage> {
    return this.client.get<StoreAuditPage>(`${this.storePath(storeId)}/audit`, auditQuery(params), options)
  }

  /**
   * The kinds of change in this shop's audit log, each with its label, for a filter list. `store:audit.read`.
   *
   * Errors: 403 store_forbidden; 404 not_found.
   */
  async getAuditActions(storeId: string, options?: RequestOptions): Promise<{ data: StoreAuditAction[] }> {
    return this.client.get<{ data: StoreAuditAction[] }>(`${this.storePath(storeId)}/audit/actions`, undefined, options)
  }

  /**
   * The categories this shop listed in most recently, newest use first, for the top of the category picker. Read from the shop's
   * own pieces (any status but removed); a retired category is left out. `limit` 1 to 20, default 6. `store:listings.manage`.
   *
   * Errors: 403 store_forbidden; 404 not_found.
   */
  async getRecentCategories(storeId: string, params?: { limit?: number }, options?: RequestOptions): Promise<{ data: RecentCategory[] }> {
    return this.client.get<{ data: RecentCategory[] }>(`${this.storePath(storeId)}/recent-categories`, params?.limit !== undefined ? { limit: params.limit } : undefined, options)
  }

  // ── Shop limit ────────────────────────────────────────────────────────────

  /** The caller's shop limit, how many shops they own, and their latest request for more. */
  async getStoreLimit(options?: RequestOptions): Promise<StoreLimitState> {
    return this.client.get<StoreLimitState>('/listings/store-limit-request', undefined, options)
  }

  /**
   * Ask for a higher shop limit, at the limit, with a reason of at least 30 characters. One request
   * at a time.
   *
   * Errors: 400 invalid_input; 403 not_a_retail_seller; 409 not_at_limit, request_pending.
   */
  async requestStoreLimit(input: RequestStoreLimitInput, options?: RequestOptions): Promise<StoreLimitState> {
    return this.client.post<StoreLimitState>('/listings/store-limit-request', input, options)
  }

  private storePath(storeId: string): string {
    return `/listings/stores/${encodeURIComponent(storeId)}`
  }
}

/** Whether an error asks the caller to sign in again with a second factor before retrying. */
export function stepUpRequired(error: unknown): boolean {
  return error instanceof APIError && error.code === 'step_up_required'
}

/** A shop that takes no orders now, from {@link shopsNotTakingOrders}. */
export interface ShopNotTakingOrders {
  store_id: string | null
  /** `store_away`: the team went away. `store_paused`: paused after cancellations. */
  reason: 'store_away' | 'store_paused'
  /** When it takes orders again, if known. */
  until: string | null
}

/**
 * The shops an error says take no orders now (away, or paused after cancellations): one from adding
 * to the cart, one or more from checkout. Empty for any other error.
 */
export function shopsNotTakingOrders(error: unknown): ShopNotTakingOrders[] {
  if (!(error instanceof APIError) || (error.code !== 'store_away' && error.code !== 'store_paused')) return []
  const body = (error.body ?? {}) as {
    store_id?: string; away_until?: string | null; paused_until?: string | null
    stores?: Array<{ store_id: string; reason: 'store_away' | 'store_paused'; until: string }>
  }
  if (Array.isArray(body.stores)) return body.stores.map((shop) => ({ store_id: shop.store_id, reason: shop.reason, until: shop.until }))
  const reason = error.code
  return [{ store_id: body.store_id ?? null, reason, until: (reason === 'store_away' ? body.away_until : body.paused_until) ?? null }]
}