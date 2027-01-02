import { APIClient } from '../client'
import type {
  BlockedIp, MarketWaitlistCount, SystemStats, AdminPayoutSummary, AdminUserListItem, AdminUserDetail, AdminStoreListItem,
  AdminStoreDetail, AdminVerificationItem, StiEvent, AdminListingItem,
  AdminOrderListItem, AdminOrderDetail, AdminPayoutItem, AdminRefundItem, AdminRefundSendResult, AdminRefundStatus, AdminReport,
  AdminShopLimitRequestsPage, AdminShopTeam, DecideShopLimitInput, DecideShopLimitResult, StoreLimitRequestStatus,
  AdminVaziOutfit, RequestOptions, AdminPermission, AdminRolePreset,
  AdminPermissionDescription, AdminOperator, AdminAuditEntry, AdminAuditQuery, PendingPayoutApproval,
  AdminWholesalePendingStore, OAuthClientSummary, OAuthClient, RegisterOAuthClientInput,
  RegisteredOAuthClient, OidcSigningKey, LibraryDocument, LibraryListing, LibraryOccurrenceRecorded,
  AdminMessageReportList, AdminMessageReportDetail, MessageReportStatus, ResolveMessageReportInput, ResolveMessageReportResult,
  AdminCategory, CategoryTreeNode, CreateCategoryInput, MoveCategoryInput, UpdateCategoryInput,
  AdminCollection, CreateCollectionInput, StatsTimeseriesPoint, UpdateCollectionInput, ServiceUpdate, ServiceUpdateInput,
  AdminAttribute, AdminAttributeCatalogue, AdminAttributeLink, AdminAttributeValue, AdminSize, AddSizeInput, CreateAttributeInput,
  CreateAttributeValueInput, CreatedAttributeValue, SetCategoryAttributeInput, TypedAttributeValues, UpdateAttributeValueInput,
  AdminCategorySuggestion, DecideCategorySuggestionInput, ModerationListing,
  SearchSynonym, SearchRanking, SearchRankingWeights, SearchReport,
  AdminIdentityCheck, ApproveIdentityCheckInput, IdentityCheckListStatus, RejectIdentityCheckInput, RejectWholesaleApplicationInput,
  FileResponse, PlatformSetting, PlatformSettingDetail, ChangePlatformSettingInput, ChangePlatformSettingResult, SendTestNotificationResult,
} from '../types'

export class AdminModule {
  constructor(private readonly client: APIClient) {}

  // ── IP Blocking ──

  /**
   * @deprecated Pass a reason as the second argument. Kept source-compatible because the method was
   * already published, even though the endpoint did not exist at the time.
   */
  async blockIp(ip: string, durationHours?: number, options?: RequestOptions): Promise<{ ok: true; blocked: string; hours: number; expires_at: string; note: string }>
  async blockIp(ip: string, reason: string, durationHours?: number, options?: RequestOptions): Promise<{ ok: true; blocked: string; hours: number; expires_at: string; note: string }>
  async blockIp(
    ip: string,
    reasonOrDuration: string | number = 24,
    durationOrOptions?: number | RequestOptions,
    maybeOptions?: RequestOptions,
  ): Promise<{ ok: true; blocked: string; hours: number; expires_at: string; note: string }> {
    const modern = typeof reasonOrDuration === 'string'
    const reason = modern ? reasonOrDuration : 'No reason supplied by legacy SDK caller'
    const durationHours = modern
      ? (typeof durationOrOptions === 'number' ? durationOrOptions : 24)
      : reasonOrDuration
    const options = modern
      ? (typeof durationOrOptions === 'object' ? durationOrOptions : maybeOptions)
      : (typeof durationOrOptions === 'object' ? durationOrOptions : undefined)

    return this.client.post<{ ok: true; blocked: string; hours: number; expires_at: string; note: string }>(
      '/admin/block-ip',
      { ip, reason, duration_hours: durationHours },
      options,
    )
  }

  async unblockIp(ip: string, options?: RequestOptions): Promise<{ ok: true; unblocked: string }> {
    return this.client.post<{ ok: true; unblocked: string }>('/admin/unblock-ip', { ip }, options)
  }

  async getBlockedIps(options?: RequestOptions): Promise<{ data: BlockedIp[] }> {
    return this.client.get<{ data: BlockedIp[] }>('/admin/blocked-ips', undefined, options)
  }

  // ── Stats ──

  /**
   * How many people wait for each market that is not open yet: counts per market and kind, never a contact.
   * Auth: operator with `admin:read`.
   */
  async marketWaitlistCounts(options?: RequestOptions): Promise<{ data: MarketWaitlistCount[] }> {
    return this.client.get<{ data: MarketWaitlistCount[] }>('/admin/market-waitlist', undefined, options)
  }

  async getSystemStats(options?: RequestOptions): Promise<SystemStats> {
    return this.client.get<SystemStats>('/admin/stats', undefined, options)
  }

  /**
   * A daily series. `market` scopes the answer to one market. A `gmv` point may carry `currency_code` (ISO 4217): the currency its
   * `value` is in whole units of, one series per currency. A point without it is in no stated currency.
   */
  async getStatsTimeseries(params?: { metric?: 'orders' | 'gmv' | 'users'; days?: number; market?: string }, options?: RequestOptions): Promise<{ metric: string; days: number; data: StatsTimeseriesPoint[] }> {
    return this.client.get<{ metric: string; days: number; data: StatsTimeseriesPoint[] }>('/admin/stats/timeseries', params as Record<string, string | number | boolean | undefined>, options)
  }

  async getStatsByCity(options?: RequestOptions): Promise<{ data: { city: string; orders: number; gmv: number }[] }> {
    return this.client.get<{ data: { city: string; orders: number; gmv: number }[] }>('/admin/stats/by-city', undefined, options)
  }

  // ── Users ──

  async listUsers(params?: { q?: string; page?: number }, options?: RequestOptions): Promise<{ data: AdminUserListItem[]; page: number; page_size: number }> {
    return this.client.get<{ data: AdminUserListItem[]; page: number; page_size: number }>('/admin/users', params as Record<string, string | number | boolean | undefined>, options)
  }

  async getUser(userId: string, options?: RequestOptions): Promise<AdminUserDetail> {
    return this.client.get<AdminUserDetail>(`/admin/users/${userId}`, undefined, options)
  }

  async suspendUser(userId: string, reason: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/users/${userId}/suspend`, { reason }, options)
  }

  async unsuspendUser(userId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/users/${userId}/unsuspend`, undefined, options)
  }

  async setUserRole(userId: string, role: string, action: 'grant' | 'revoke', options?: RequestOptions): Promise<{ ok: true; roles: string[] }> {
    return this.client.post<{ ok: true; roles: string[] }>(`/admin/users/${userId}/roles`, { role, action }, options)
  }

  async revokeUserSessions(userId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/users/${userId}/revoke-sessions`, undefined, options)
  }

  // ── Stores ──

  /** Stores, newest first. `seller_id` lists one seller's stores (exact match). */
  async listStores(params?: { q?: string; seller_id?: string; verified?: 0 | 1; tier?: 'free' | 'pro'; page?: number }, options?: RequestOptions): Promise<{ data: AdminStoreListItem[]; page: number; page_size: number }> {
    return this.client.get<{ data: AdminStoreListItem[]; page: number; page_size: number }>('/admin/stores', params as Record<string, string | number | boolean | undefined>, options)
  }

  async getStore(storeId: string, options?: RequestOptions): Promise<AdminStoreDetail> {
    return this.client.get<AdminStoreDetail>(`/admin/stores/${storeId}`, undefined, options)
  }

  async verifyStore(storeId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/stores/${storeId}/verify`, undefined, options)
  }

  async unverifyStore(storeId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/stores/${storeId}/unverify`, undefined, options)
  }

  // ── Verification Queue ──

  /**
   * Read a private document as an operator. Dispute evidence needs `admin:read`; identity documents
   * and wholesale verification photos need `sellers:verify`.
   */
  async getDocument(documentId: string, options?: RequestOptions): Promise<FileResponse> {
    return this.client.getFile(`/admin/documents/${encodeURIComponent(documentId)}`, undefined, options)
  }

  // -- Identity checks (requires sellers:verify) --

  /**
   * Identity checks in one status, `review` by default. At most 200: oldest first, except `decided`
   * (passed and failed), which is newest decision first. `400 invalid_status` for any other value.
   */
  async listIdentityChecks(params?: { status?: IdentityCheckListStatus }, options?: RequestOptions): Promise<{ data: AdminIdentityCheck[] }> {
    return this.client.get<{ data: AdminIdentityCheck[] }>('/admin/identity-checks', params as Record<string, string> | undefined, options)
  }

  /**
   * Pass an identity check and raise the seller's tier. Audited. `409 under_18`, `check_decided`
   * or `identity_in_use`; `404 not_found`; `400 invalid_input`.
   */
  async approveIdentityCheck(id: string, input: ApproveIdentityCheckInput, options?: RequestOptions): Promise<{ ok: true; status: 'passed' }> {
    return this.client.post<{ ok: true; status: 'passed' }>(`/admin/identity-checks/${encodeURIComponent(id)}/approve`, input, options)
  }

  /** Fail an identity check. Audited. `409 check_decided`; `404 not_found`; `400 invalid_input`. */
  async rejectIdentityCheck(id: string, input: RejectIdentityCheckInput, options?: RequestOptions): Promise<{ ok: true; status: 'failed' }> {
    return this.client.post<{ ok: true; status: 'failed' }>(`/admin/identity-checks/${encodeURIComponent(id)}/reject`, input, options)
  }

  async listVerifications(params?: { status?: 'pending' | 'verified' | 'rejected' | 'unverified'; page?: number }, options?: RequestOptions): Promise<{ data: AdminVerificationItem[]; page: number; page_size: number }> {
    return this.client.get<{ data: AdminVerificationItem[]; page: number; page_size: number }>('/admin/verifications', params as Record<string, string | number | boolean | undefined>, options)
  }

  async approveVerification(userId: string, options?: RequestOptions): Promise<{ ok: true; verification_status: 'verified' }> {
    return this.client.post<{ ok: true; verification_status: 'verified' }>(`/admin/verifications/${userId}/approve`, undefined, options)
  }

  /**
   * Reject a seller's verification. `reason` (1–500 characters) is required and shown to the seller.
   * 409 `already_decided` when already rejected.
   */
  async rejectVerification(userId: string, reason: string, options?: RequestOptions): Promise<{ ok: true; verification_status: 'rejected' }> {
    return this.client.post<{ ok: true; verification_status: 'rejected' }>(`/admin/verifications/${userId}/reject`, { reason }, options)
  }

  // ── STI ──

  async adjustSti(userId: string, input: { score?: number; delta?: number; reason: string }, options?: RequestOptions): Promise<{ ok: true; score_before: number; score_after: number }> {
    return this.client.post<{ ok: true; score_before: number; score_after: number }>(`/admin/sellers/${userId}/sti`, input, options)
  }

  async getStiEvents(userId: string, params?: { page?: number }, options?: RequestOptions): Promise<{ data: StiEvent[]; page: number; page_size: number }> {
    return this.client.get<{ data: StiEvent[]; page: number; page_size: number }>(`/admin/sellers/${userId}/sti-events`, params as Record<string, string | number | boolean | undefined>, options)
  }

  // ── Listings Moderation ──

  async listListings(params?: { status?: string; photo_verified?: 0 | 1; page?: number }, options?: RequestOptions): Promise<{ data: AdminListingItem[]; page: number; page_size: number }> {
    return this.client.get<{ data: AdminListingItem[]; page: number; page_size: number }>('/admin/listings', params as Record<string, string | number | boolean | undefined>, options)
  }

  async removeListing(listingId: string, reason?: string, options?: RequestOptions): Promise<{ ok: true; status: 'removed' }> {
    return this.client.post<{ ok: true; status: 'removed' }>(`/admin/listings/${listingId}/remove`, reason ? { reason } : undefined, options)
  }

  async reinstateListing(listingId: string, options?: RequestOptions): Promise<{ ok: true; status: 'active' }> {
    return this.client.post<{ ok: true; status: 'active' }>(`/admin/listings/${listingId}/reinstate`, undefined, options)
  }

  // ── Orders ──

  async listOrders(params?: { status?: string; q?: string; page?: number }, options?: RequestOptions): Promise<{ data: AdminOrderListItem[]; page: number; page_size: number }> {
    return this.client.get<{ data: AdminOrderListItem[]; page: number; page_size: number }>('/admin/orders', params as Record<string, string | number | boolean | undefined>, options)
  }

  async getOrder(orderId: string, options?: RequestOptions): Promise<AdminOrderDetail> {
    return this.client.get<AdminOrderDetail>(`/admin/orders/${orderId}`, undefined, options)
  }

  async forceTransitionOrder(orderId: string, status: string, note?: string, options?: RequestOptions): Promise<{ ok: true; status: string }> {
    return this.client.post<{ ok: true; status: string }>(`/admin/orders/${orderId}/transition`, { status, note }, options)
  }

  // ── Payouts ──

  /** Sums of payouts in whole units. `currency_code` is their one currency, or `null` when they span several (`currencies`) or there are none. */
  async getPayoutSummary(options?: RequestOptions): Promise<AdminPayoutSummary> {
    return this.client.get<AdminPayoutSummary>('/admin/payouts/summary', undefined, options)
  }

  async listPayouts(params?: { status?: 'pending' | 'sent' | 'failed'; on_hold?: 0 | 1; needs_correlation?: 0 | 1; page?: number }, options?: RequestOptions): Promise<{ data: AdminPayoutItem[]; page: number; page_size: number }> {
    return this.client.get<{ data: AdminPayoutItem[]; page: number; page_size: number }>('/admin/payouts', params as Record<string, string | number | boolean | undefined>, options)
  }

  async disbursePayout(payoutId: string, options?: RequestOptions): Promise<{ ok: true; result: unknown }> {
    return this.client.post<{ ok: true; result: unknown }>(`/admin/payouts/${payoutId}/disburse`, undefined, options)
  }

  // ── Refunds ──

  /**
   * Refunds owed to buyers, newest first, 25 per page. `admin:read`.
   *
   * Errors: 400 invalid_input (unknown status).
   */
  async listRefunds(params?: { status?: AdminRefundStatus; page?: number }, options?: RequestOptions): Promise<{ data: AdminRefundItem[]; page: number; page_size: number }> {
    return this.client.get<{ data: AdminRefundItem[]; page: number; page_size: number }>('/admin/refunds', params as Record<string, string | number | boolean | undefined> | undefined, options)
  }

  /**
   * Send a pending refund to the number that paid. `payouts:disburse` with a recent passkey.
   *
   * Errors: 403 forbidden; 404 refund_not_found; 409 refund_sandbox_payment, refund_number_unavailable;
   * 503 refund_disbursement_paused, refund_method_unsupported.
   */
  async sendRefund(refundId: string, options?: RequestOptions): Promise<AdminRefundSendResult> {
    return this.client.post<AdminRefundSendResult>(`/admin/refunds/${encodeURIComponent(refundId)}/send`, undefined, options)
  }

  // ── Category tree ──

  /** The whole tree, retired categories included, with listing counts. Needs `admin:read`. */
  async getCategoryTree(options?: RequestOptions): Promise<CategoryTreeNode[]> {
    const response = await this.client.get<{ data: CategoryTreeNode[] }>('/admin/categories', undefined, options)
    return response.data
  }

  /**
   * Add a category under a parent. Needs `categories:manage`.
   * Errors: 400 invalid_input, invalid_slug, too_deep; 404 not_found (parent); 409 slug_taken, parent_retired.
   */
  async createCategory(input: CreateCategoryInput, options?: RequestOptions): Promise<AdminCategory> {
    return this.client.post<AdminCategory>('/admin/categories', input, options)
  }

  /**
   * Rename, reorder, change the new-only rule or the picture. Needs `categories:manage`.
   * Errors: 400 invalid_input, invalid_slug; 404 not_found; 409 slug_taken.
   */
  async updateCategory(categoryId: string, input: UpdateCategoryInput, options?: RequestOptions): Promise<AdminCategory> {
    return this.client.patch<AdminCategory>(`/admin/categories/${encodeURIComponent(categoryId)}`, input, options)
  }

  /**
   * Upload a category's picture as multipart/form-data (field `file`): a WebP, JPEG or PNG of at most
   * 2 MB, type read from the file's bytes. It is stored under a versioned key in the curated folder and
   * the category's `image_url` is set to it; the previous file is kept. Returns the updated category.
   * Needs `categories:manage`.
   *
   * Errors: 400 file_required, empty_file, invalid_image, image_too_large; 404 not_found (unknown or
   * retired category); 503 storage_unavailable.
   */
  async uploadCategoryPicture(categoryId: string, file: Blob, options?: RequestOptions): Promise<AdminCategory> {
    const formData = new FormData()
    formData.append('file', file)
    return this.client.post<AdminCategory>(`/admin/categories/${encodeURIComponent(categoryId)}/picture`, formData, options)
  }
  /**
   * Move a category, with its whole branch, under another. Needs `categories:manage`.
   * Errors: 400 cannot_move_section, move_into_own_branch, too_deep; 404 not_found; 409 parent_retired.
   */
  async moveCategory(categoryId: string, input: MoveCategoryInput, options?: RequestOptions): Promise<AdminCategory> {
    return this.client.post<AdminCategory>(`/admin/categories/${encodeURIComponent(categoryId)}/move`, input, options)
  }

  /**
   * Retire a category and its branch. Its pieces stay until edited. Needs `categories:manage`.
   * Errors: 400 cannot_retire_section; 404 not_found.
   */
  async retireCategory(categoryId: string, options?: RequestOptions): Promise<AdminCategory> {
    return this.client.post<AdminCategory>(`/admin/categories/${encodeURIComponent(categoryId)}/retire`, undefined, options)
  }

  /**
   * Bring back a retired category and its branch. Needs `categories:manage`.
   * Errors: 404 not_found; 409 parent_retired.
   */
  async restoreCategory(categoryId: string, options?: RequestOptions): Promise<AdminCategory> {
    return this.client.post<AdminCategory>(`/admin/categories/${encodeURIComponent(categoryId)}/restore`, undefined, options)
  }

  // ── Category attributes ──

  /** Every attribute with its values and where it applies, and every size system. Needs `admin:read`. */
  async getAttributeCatalogue(options?: RequestOptions): Promise<AdminAttributeCatalogue> {
    return this.client.get<AdminAttributeCatalogue>('/admin/attributes', undefined, options)
  }

  /** Values sellers typed that match nothing, most used first. Needs `admin:read`. Errors: 404 not_found. */
  async getTypedAttributeValues(attributeId: string, options?: RequestOptions): Promise<TypedAttributeValues> {
    return this.client.get<TypedAttributeValues>(`/admin/attributes/${encodeURIComponent(attributeId)}/typed`, undefined, options)
  }

  /** Needs `categories:manage`. Errors: 400 invalid_input; 404 not_found (depends_on); 409 attribute_exists. */
  async createAttribute(input: CreateAttributeInput, options?: RequestOptions): Promise<Omit<AdminAttribute, 'values' | 'categories' | 'filterable' | 'can_be_option'> & { filterable: number; can_be_option: number }> {
    return this.client.post('/admin/attributes', input, options)
  }

  /**
   * Add a list value; every typed value matching its label or aliases is filed under it.
   * Needs `categories:manage`. Errors: 400 not_a_list, invalid_slug, parent_required, invalid_parent; 404 not_found; 409 value_exists.
   */
  async addAttributeValue(attributeId: string, input: CreateAttributeValueInput, options?: RequestOptions): Promise<CreatedAttributeValue> {
    return this.client.post<CreatedAttributeValue>(`/admin/attributes/${encodeURIComponent(attributeId)}/values`, input, options)
  }

  /** Needs `categories:manage`. Errors: 400 invalid_input; 404 not_found. */
  async updateAttributeValue(valueId: string, input: UpdateAttributeValueInput, options?: RequestOptions): Promise<AdminAttributeValue> {
    return this.client.patch<AdminAttributeValue>(`/admin/attribute-values/${encodeURIComponent(valueId)}`, input, options)
  }

  /** Attach an attribute to a category, or change how strongly it is asked for. Needs `categories:manage`. */
  async setCategoryAttribute(categoryId: string, attributeId: string, input: SetCategoryAttributeInput, options?: RequestOptions): Promise<AdminAttributeLink> {
    return this.client.put<AdminAttributeLink>(`/admin/categories/${encodeURIComponent(categoryId)}/attributes/${encodeURIComponent(attributeId)}`, input, options)
  }

  /** Stop asking for it there; attachments higher up still apply. Needs `categories:manage`. Errors: 404 not_found. */
  async removeCategoryAttribute(categoryId: string, attributeId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/admin/categories/${encodeURIComponent(categoryId)}/attributes/${encodeURIComponent(attributeId)}`, undefined, options)
  }

  /** Needs `categories:manage`. Errors: 404 not_found; 409 size_exists. */
  async addSize(systemId: string, input: AddSizeInput, options?: RequestOptions): Promise<AdminSize> {
    return this.client.post<AdminSize>(`/admin/size-systems/${encodeURIComponent(systemId)}/sizes`, input, options)
  }

  // -- Service updates --

  /** The 50 latest. `admin:read`. */
  async listServiceUpdates(options?: RequestOptions): Promise<ServiceUpdate[]> {
    return (await this.client.get<{ data: ServiceUpdate[] }>('/admin/service-updates', undefined, options)).data
  }

  /**
   * Send a service update as a pop-up on the web, the app and the console. One to everyone waits for
   * a second operator. Needs `broadcast:send`.
   *
   * @throws {APIError} `400 invalid_input`; `413 audience_too_large`; `503 notifications_unavailable`.
   */
  async createServiceUpdate(input: ServiceUpdateInput, options?: RequestOptions): Promise<ServiceUpdate> {
    return this.client.post<ServiceUpdate>('/admin/service-updates', input, options)
  }

  /** Send it to yourself only. Needs `broadcast:send`. */
  async testServiceUpdate(input: ServiceUpdateInput, options?: RequestOptions): Promise<{ ok: true; sent_to: string; at: string }> {
    return this.client.post<{ ok: true; sent_to: string; at: string }>('/admin/service-updates/test', input, options)
  }

  /** @throws {APIError} `403 second_approver_required` (your own); `409 not_pending`; `404 not_found`. */
  async approveServiceUpdate(id: string, options?: RequestOptions): Promise<ServiceUpdate> {
    return this.client.post<ServiceUpdate>(`/admin/service-updates/${encodeURIComponent(id)}/approve`, undefined, options)
  }

  /** @throws {APIError} `409 not_pending`; `404 not_found`. */
  async rejectServiceUpdate(id: string, options?: RequestOptions): Promise<ServiceUpdate> {
    return this.client.post<ServiceUpdate>(`/admin/service-updates/${encodeURIComponent(id)}/reject`, undefined, options)
  }

  /** End a live update early; its pop-up comes down everywhere. @throws {APIError} `409 not_live`. */
  async endServiceUpdate(id: string, options?: RequestOptions): Promise<ServiceUpdate> {
    return this.client.post<ServiceUpdate>(`/admin/service-updates/${encodeURIComponent(id)}/end`, undefined, options)
  }

  // -- Category suggestions --

  /**
   * Shops' category suggestions: pending oldest first (the default), decided latest first, up to 200.
   * `admin:read`.
   */
  async listCategorySuggestions(status?: 'pending' | 'decided' | 'all', options?: RequestOptions): Promise<AdminCategorySuggestion[]> {
    return (await this.client.get<{ data: AdminCategorySuggestion[] }>('/admin/category-suggestions', status ? { status } : undefined, options)).data
  }

  /**
   * Decide a suggestion: add the category (created like `createCategory`), point to an existing one, or
   * decline. The shop is told. Needs `categories:manage`.
   *
   * Errors: 400 invalid_input (and the errors of `createCategory` for `added`); 404 not_found,
   * category_not_found; 409 already_decided, retired_category.
   */
  async decideCategorySuggestion(id: string, input: DecideCategorySuggestionInput, options?: RequestOptions): Promise<AdminCategorySuggestion> {
    return this.client.post<AdminCategorySuggestion>(`/admin/category-suggestions/${encodeURIComponent(id)}/decide`, input, options)
  }

  // -- Moderation: variants --

  /**
   * A listing as moderation sees it: its photos, options with their values, and variants, in one request.
   * `admin:read`. Errors: 404 not_found.
   */
  async getModerationListing(id: string, options?: RequestOptions): Promise<ModerationListing> {
    return this.client.get<ModerationListing>(`/admin/listings/${encodeURIComponent(id)}`, undefined, options)
  }

  /**
   * Unlink the photo of one option value (the file is kept) and tell the seller. `listings:moderate`.
   *
   * Errors: 400 invalid_input (reason is 3 to 280 characters); 404 not_found (the value is not on that
   * listing, or has no photo).
   */
  async removeOptionValuePhoto(listingId: string, valueId: string, reason: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/listings/${encodeURIComponent(listingId)}/option-values/${encodeURIComponent(valueId)}/remove-photo`, { reason }, options)
  }

  // -- Search console --

  /** Every synonym, by canonical word then term. `admin:read`. */
  async listSearchSynonyms(options?: RequestOptions): Promise<SearchSynonym[]> {
    return (await this.client.get<{ data: SearchSynonym[] }>('/admin/search/synonyms', undefined, options)).data
  }

  /**
   * Add a synonym, or change what a term means. Words are lowercased, 2 to 40 characters of letters,
   * digits, spaces, hyphens and apostrophes. Search reads the change at once. Needs `categories:manage`.
   *
   * Errors: 400 invalid_input (including a term that means itself).
   */
  async saveSearchSynonym(input: { term: string; canonical: string }, options?: RequestOptions): Promise<{ term: string; canonical: string }> {
    return this.client.post<{ term: string; canonical: string }>('/admin/search/synonyms', input, options)
  }

  /** Remove a synonym. Needs `categories:manage`. Errors: 404 not_found. */
  async deleteSearchSynonym(term: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/admin/search/synonyms/${encodeURIComponent(term)}`, undefined, options)
  }

  /** The saved ranking weights; `weights` is `null` while none are saved. `admin:read`. */
  async getSearchRanking(options?: RequestOptions): Promise<SearchRanking> {
    return this.client.get<SearchRanking>('/admin/search/ranking', undefined, options)
  }

  /**
   * Save the ranking weights. All six are required, each 0 to 10. Needs `categories:manage`.
   *
   * Errors: 400 invalid_input.
   */
  async saveSearchRanking(weights: SearchRankingWeights, options?: RequestOptions): Promise<{ weights: SearchRankingWeights; updated_at: string }> {
    return this.client.put<{ weights: SearchRankingWeights; updated_at: string }>('/admin/search/ranking', weights, options)
  }

  /**
   * Searches that found nothing or were rarely clicked over the last `days` (default 7, from 1 to 90).
   * `admin:read`.
   */
  async getSearchReport(days?: number, options?: RequestOptions): Promise<SearchReport> {
    return this.client.get<SearchReport>('/admin/search/report', days === undefined ? undefined : { days }, options)
  }
  // -- Collections --

  /** Every collection, retired ones last, each in its order. `admin:read`. */
  async listCollections(options?: RequestOptions): Promise<AdminCollection[]> {
    return (await this.client.get<{ data: AdminCollection[] }>('/admin/collections', undefined, options)).data
  }

  /** Needs `categories:manage`. Errors: 400 invalid_input (bad filters, unknown category); 409 slug_taken. */
  async createCollection(input: CreateCollectionInput, options?: RequestOptions): Promise<AdminCollection> {
    return this.client.post<AdminCollection>('/admin/collections', input, options)
  }

  /** Needs `categories:manage`. Errors: 400 invalid_input; 404 not_found; 409 slug_taken. */
  async updateCollection(id: string, input: UpdateCollectionInput, options?: RequestOptions): Promise<AdminCollection> {
    return this.client.patch<AdminCollection>(`/admin/collections/${encodeURIComponent(id)}`, input, options)
  }

  /** Put collections in this order; those not named follow. Needs `categories:manage`. Errors: 404 not_found. */
  async orderCollections(ids: string[], options?: RequestOptions): Promise<AdminCollection[]> {
    return (await this.client.put<{ data: AdminCollection[] }>('/admin/collections/order', { ids }, options)).data
  }

  /** Take a collection off the home page, categories and search; its page answers 404. Needs `categories:manage`. */
  async retireCollection(id: string, options?: RequestOptions): Promise<AdminCollection> {
    return this.client.post<AdminCollection>(`/admin/collections/${encodeURIComponent(id)}/retire`, undefined, options)
  }

  /** Needs `categories:manage`. */
  async restoreCollection(id: string, options?: RequestOptions): Promise<AdminCollection> {
    return this.client.post<AdminCollection>(`/admin/collections/${encodeURIComponent(id)}/restore`, undefined, options)
  }

  /**
   * Upload a collection's picture as multipart/form-data (field `file`): a WebP, JPEG or PNG of at most
   * 2 MB, type read from the file's bytes. It is stored under a versioned key in the curated folder and
   * the collection's `image_url` is set to it; the previous file is kept. Returns the updated collection.
   * Needs `categories:manage`.
   *
   * Errors: 400 file_required, empty_file, invalid_image, image_too_large; 404 not_found (unknown or
   * retired collection); 503 storage_unavailable.
   */
  async uploadCollectionPicture(id: string, file: Blob, options?: RequestOptions): Promise<AdminCollection> {
    const formData = new FormData()
    formData.append('file', file)
    return this.client.post<AdminCollection>(`/admin/collections/${encodeURIComponent(id)}/picture`, formData, options)
  }
  /**
   * Requests for a higher shop limit, 25 per page: pending oldest first, decided latest first.
   * `admin:read`.
   *
   * Errors: 400 invalid_input (unknown status).
   */
  async listShopLimitRequests(params?: { status?: StoreLimitRequestStatus; page?: number }, options?: RequestOptions): Promise<AdminShopLimitRequestsPage> {
    return this.client.get<AdminShopLimitRequestsPage>('/admin/shop-limit-requests', params, options)
  }

  /**
   * A shop's active members and one page of its audit log, 50 entries newest first, closed shops
   * included. `admin:read`.
   *
   * Errors: 403 forbidden; 404 not_found.
   */
  async getShopTeam(storeId: string, params?: { page?: number }, options?: RequestOptions): Promise<AdminShopTeam> {
    return this.client.get<AdminShopTeam>(`/admin/stores/${encodeURIComponent(storeId)}/team`, params, options)
  }

  /**
   * Approve a request with a new limit (above the current one, at most 50), or reject it with a note
   * of at least 10 characters. The owner is told. `sellers:verify`.
   *
   * Errors: 400 invalid_input; 403 forbidden; 404 not_found (not pending).
   */
  async decideShopLimitRequest(requestId: string, input: DecideShopLimitInput, options?: RequestOptions): Promise<DecideShopLimitResult> {
    return this.client.post<DecideShopLimitResult>(`/admin/shop-limit-requests/${encodeURIComponent(requestId)}/decide`, input, options)
  }

  // ── Reports Moderation ──

  async listReports(params?: { status?: 'open' | 'reviewed' | 'dismissed' | 'actioned'; type?: 'listing' | 'review' | 'store' | 'user'; page?: number }, options?: RequestOptions): Promise<{ data: AdminReport[]; page: number; page_size: number }> {
    return this.client.get<{ data: AdminReport[]; page: number; page_size: number }>('/admin/reports', params as Record<string, string | number | boolean | undefined>, options)
  }

  async resolveReport(reportId: string, status: 'reviewed' | 'dismissed' | 'actioned', note?: string, options?: RequestOptions): Promise<{ ok: true; status: string }> {
    return this.client.post<{ ok: true; status: string }>(`/admin/reports/${reportId}/resolve`, { status, note }, options)
  }

  // ── Review Moderation ──

  async removeReview(reviewId: string, reason?: string, options?: RequestOptions): Promise<{ ok: true; hidden: true }> {
    return this.client.post<{ ok: true; hidden: true }>(`/admin/reviews/${reviewId}/remove`, reason ? { reason } : undefined, options)
  }

  async reinstateReview(reviewId: string, options?: RequestOptions): Promise<{ ok: true; hidden: false }> {
    return this.client.post<{ ok: true; hidden: false }>(`/admin/reviews/${reviewId}/reinstate`, undefined, options)
  }

  /** Hide a shop's reply to a review from buyers, with a reason. `listings:moderate`. Errors: 400 invalid_input; 404 not_found. */
  async removeReviewReply(reviewId: string, reason: string, options?: RequestOptions): Promise<{ ok: true; hidden: true }> {
    return this.client.post<{ ok: true; hidden: true }>(`/admin/reviews/${encodeURIComponent(reviewId)}/reply/remove`, { reason }, options)
  }

  /** Show a removed reply again. `listings:moderate`. Errors: 404 not_found. */
  async reinstateReviewReply(reviewId: string, options?: RequestOptions): Promise<{ ok: true; hidden: false }> {
    return this.client.post<{ ok: true; hidden: false }>(`/admin/reviews/${encodeURIComponent(reviewId)}/reply/reinstate`, undefined, options)
  }

  // ── Messaging safety reports ──

  /**
   * The messaging safety queue: reported conversations and messages, oldest first, 25 per page.
   * Each report carries the reported side's recent risk signals and a `priority` derived from them;
   * priority orders the queue and decides nothing. Requires `admin:read`.
   */
  async listMessageReports(params?: { status?: MessageReportStatus; page?: number }, options?: RequestOptions): Promise<AdminMessageReportList> {
    return this.client.get<AdminMessageReportList>('/admin/message-reports', params as Record<string, string | number | boolean | undefined>, options)
  }

  /**
   * Open one report for review: the report, up to 100 messages of its thread as delivered, and the
   * unmasked original of the reported message when one exists and may be released. Requires
   * `audit:read` and a recent passkey sign-in (403 `reauthentication_required` otherwise). Opening a
   * report is recorded on the audit trail.
   */
  async getMessageReport(reportId: string, options?: RequestOptions): Promise<AdminMessageReportDetail> {
    return this.client.get<AdminMessageReportDetail>(`/admin/message-reports/${encodeURIComponent(reportId)}`, undefined, options)
  }

  /**
   * Resolve an open report. `upheld` records a risk signal against the reported side. Requires
   * `listings:moderate`. Resolving with the same status and outcome again is a safe retry
   * (`deduplicated: true`); a different resolution of an already resolved report is 409.
   */
  async resolveMessageReport(reportId: string, input: ResolveMessageReportInput, options?: RequestOptions): Promise<ResolveMessageReportResult> {
    return this.client.post<ResolveMessageReportResult>(`/admin/message-reports/${encodeURIComponent(reportId)}/resolve`, input, options)
  }

  // ── Platform settings ──

  /** Every platform setting with its current value and whether it can be changed here. Requires `admin:read`. */
  async listSettings(options?: RequestOptions): Promise<{ settings: PlatformSetting[] }> {
    return this.client.get<{ settings: PlatformSetting[] }>('/admin/settings', undefined, options)
  }

  /** One setting and its change history, newest first. Requires `admin:read`. */
  async getSetting(key: string, options?: RequestOptions): Promise<PlatformSettingDetail> {
    return this.client.get<PlatformSettingDetail>(`/admin/settings/${encodeURIComponent(key)}`, undefined, options)
  }

  /**
   * Change an editable setting. Requires `roles:grant` and a recent passkey (403
   * `reauthentication_required` otherwise). Errors: 403 `not_editable` for payment and messaging
   * settings, 400 `invalid_value`, 409 `would_lock_you_out` when an operator-domain change would
   * remove the caller's own domain. Recorded on the audit trail as `config.changed`.
   */
  async changeSetting(key: string, input: ChangePlatformSettingInput, options?: RequestOptions): Promise<ChangePlatformSettingResult> {
    return this.client.put<ChangePlatformSettingResult>(`/admin/settings/${encodeURIComponent(key)}`, input, options)
  }

  /**
   * Send the `ops.test_notification` event to the caller only, to check which channels reach them.
   * Delivery follows the channel modes, the test allowlist and the caller's own contacts, exactly
   * as for a real event. Requires `broadcast:send`. Presses in the same minute are one test.
   * Errors: 503 `notifications_unavailable` when the event was not accepted (nothing was sent).
   */
  async sendTestNotification(options?: RequestOptions): Promise<SendTestNotificationResult> {
    return this.client.post<SendTestNotificationResult>('/admin/notifications/test', undefined, options)
  }

  // ── VAZI Moderation ──

  async listVaziOutfits(params?: { page?: number }, options?: RequestOptions): Promise<{ data: AdminVaziOutfit[]; page: number; page_size: number }> {
    return this.client.get<{ data: AdminVaziOutfit[]; page: number; page_size: number }>('/admin/vazi/outfits', params as Record<string, string | number | boolean | undefined>, options)
  }

  async removeVaziOutfit(outfitId: string, reason?: string, options?: RequestOptions): Promise<{ ok: true; removed: true }> {
    return this.client.post<{ ok: true; removed: true }>(`/admin/vazi/outfits/${outfitId}/remove`, reason ? { reason } : undefined, options)
  }

  async reinstateVaziOutfit(outfitId: string, options?: RequestOptions): Promise<{ ok: true; removed: false }> {
    return this.client.post<{ ok: true; removed: false }>(`/admin/vazi/outfits/${outfitId}/reinstate`, undefined, options)
  }

  // ── Operators, roles, and audit ──

  async listOperators(options?: RequestOptions): Promise<{ operators: AdminOperator[] }> {
    return this.client.get<{ operators: AdminOperator[] }>('/admin/operators', undefined, options)
  }

  async listAdminRoles(options?: RequestOptions): Promise<{ roles: AdminRolePreset[]; permissions: AdminPermissionDescription[] }> {
    return this.client.get<{ roles: AdminRolePreset[]; permissions: AdminPermissionDescription[] }>('/admin/roles', undefined, options)
  }

  async grantOperatorPermission(userId: string, permission: AdminPermission, options?: RequestOptions): Promise<{ ok: true; already_held: boolean }> {
    return this.client.post<{ ok: true; already_held: boolean }>(`/admin/operators/${userId}/permissions`, { permission }, options)
  }

  async revokeOperatorPermission(userId: string, permission: AdminPermission, options?: RequestOptions): Promise<{ ok: true; note: string }> {
    return this.client.delete<{ ok: true; note: string }>(`/admin/operators/${userId}/permissions/${encodeURIComponent(permission)}`, undefined, options)
  }

  async grantOperatorRole(userId: string, role: string, options?: RequestOptions): Promise<{ ok: true; role: string; granted: AdminPermission[]; already_held: AdminPermission[] }> {
    return this.client.post<{ ok: true; role: string; granted: AdminPermission[]; already_held: AdminPermission[] }>(`/admin/operators/${userId}/roles`, { role }, options)
  }

  async getAuditLog(limit = 100, options?: RequestOptions): Promise<{ entries: AdminAuditEntry[] }> {
    return this.client.get<{ entries: AdminAuditEntry[] }>('/admin/audit', { limit }, options)
  }

  /**
   * The attributed, filterable audit trail, newest first. Pass `next_cursor` back as `before` for
   * the next page; it is null on the last page.
   */
  async listAuditLog(query: AdminAuditQuery = {}, options?: RequestOptions): Promise<{ entries: AdminAuditEntry[]; next_cursor: string | null }> {
    return this.client.get<{ entries: AdminAuditEntry[]; next_cursor: string | null }>('/admin/audit', query as Record<string, string | number | boolean | undefined>, options)
  }

  // ── Identity provider: sign-in clients (requires clients:manage) ──

  /** Every registered sign-in client, oldest first. Secrets are never included. */
  async listOAuthClients(options?: RequestOptions): Promise<{ clients: OAuthClientSummary[] }> {
    return this.client.get<{ clients: OAuthClientSummary[] }>('/admin/clients', undefined, options)
  }

  /** One client with its redirect-URI allow-list and permitted scopes. */
  async getOAuthClient(clientId: string, options?: RequestOptions): Promise<OAuthClient> {
    return this.client.get<OAuthClient>(`/admin/clients/${encodeURIComponent(clientId)}`, undefined, options)
  }

  /**
   * Register a client. A confidential client's `client_secret` is in this response only — it is
   * stored hashed and cannot be retrieved again, so hand it to the client's owner immediately.
   */
  async registerOAuthClient(input: RegisterOAuthClientInput, options?: RequestOptions): Promise<RegisteredOAuthClient> {
    return this.client.post<RegisteredOAuthClient>('/admin/clients', input, options)
  }

  /** Stop a client authorising. Clients are deactivated, never deleted, so their history stays auditable. */
  async deactivateOAuthClient(clientId: string, options?: RequestOptions): Promise<{ ok: true; is_active: false }> {
    return this.client.post<{ ok: true; is_active: false }>(`/admin/clients/${encodeURIComponent(clientId)}/deactivate`, undefined, options)
  }

  /** Replace a client's whole redirect-URI allow-list. URIs match exactly: no wildcards or prefixes. */
  async setOAuthClientRedirectUris(clientId: string, redirectUris: string[], options?: RequestOptions): Promise<{ ok: true; redirect_uris: string[] }> {
    return this.client.put<{ ok: true; redirect_uris: string[] }>(`/admin/clients/${encodeURIComponent(clientId)}/redirect-uris`, { redirect_uris: redirectUris }, options)
  }

  /** Replace the set of scopes a client may request. */
  async setOAuthClientScopes(clientId: string, scopes: string[], options?: RequestOptions): Promise<{ ok: true; scopes: string[] }> {
    return this.client.put<{ ok: true; scopes: string[] }>(`/admin/clients/${encodeURIComponent(clientId)}/scopes`, { scopes }, options)
  }

  // ── Identity provider: signing keys (requires oidc:rotate_keys) ──

  /** The signing-key window — current, previous, retired — as metadata only. */
  async listOidcSigningKeys(options?: RequestOptions): Promise<{ keys: OidcSigningKey[] }> {
    return this.client.get<{ keys: OidcSigningKey[] }>('/auth/oidc/keys', undefined, options)
  }

  /**
   * Run the rotation ceremony: a new key becomes current, the current key becomes previous (still
   * verifying), and the old previous is retired. Do not rotate twice within an id_token lifetime
   * (one hour), or tokens signed by the retired key stop verifying.
   */
  async rotateOidcSigningKey(options?: RequestOptions): Promise<{ ok: true; kid: string }> {
    return this.client.post<{ ok: true; kid: string }>('/auth/oidc/keys/rotate', undefined, options)
  }

  // ── Operations library ──

  /**
   * The library documents the caller may read: summaries only, never bodies. Any operator may call
   * this; each document's `audience` decides whether it is listed. `can_read_all` is true for a
   * caller holding `library:read_all`, who sees every document.
   */
  async listLibrary(options?: RequestOptions): Promise<LibraryListing> {
    return this.client.get<LibraryListing>('/admin/library', undefined, options)
  }

  /**
   * One library document with its markdown body. A document the caller may not read is reported
   * exactly like one that does not exist (404).
   */
  async getLibraryDocument(slug: string, options?: RequestOptions): Promise<LibraryDocument> {
    return this.client.get<LibraryDocument>(`/admin/library/${encodeURIComponent(slug)}`, undefined, options)
  }

  /**
   * Record one occurrence of a scheduled routine as done, with an optional note (at most 500
   * characters). Only an operator whose role is in the document's audience may record it
   * (`LibraryDocument.can_record`); the librarian's `library:read_all` alone is not enough.
   *
   * `dueOn` (YYYY-MM-DD) must be one of the routine's due days, no more than 45 days old and no
   * further ahead than its notice. Errors: 403 not in the audience, 404 not readable, 409 already
   * recorded (the body carries the existing `occurrence`), 422 `invalid_occurrence` with a `reason`
   * (`not_scheduled`, `not_a_due_day`, `too_early`, `too_old`). Recorded on the audit trail as
   * `library.routine.completed`.
   */
  async completeLibraryOccurrence(slug: string, dueOn: string, note?: string, options?: RequestOptions): Promise<LibraryOccurrenceRecorded> {
    return this.client.post<LibraryOccurrenceRecorded>(
      `/admin/library/${encodeURIComponent(slug)}/occurrences/${encodeURIComponent(dueOn)}/complete`,
      note ? { note } : {},
      options,
    )
  }
  // ── Payout approval ──

  async listPayoutsAwaitingApproval(options?: RequestOptions): Promise<{ payouts: PendingPayoutApproval[] }> {
    return this.client.get<{ payouts: PendingPayoutApproval[] }>('/admin/payouts/pending-approval', undefined, options)
  }

  async approvePayout(payoutId: string, options?: RequestOptions): Promise<{ ok: true; already_approved: boolean }> {
    return this.client.post<{ ok: true; already_approved: boolean }>(`/admin/payouts/${payoutId}/approve`, undefined, options)
  }

  async holdPayout(payoutId: string, reason: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/payouts/${payoutId}/hold`, { reason }, options)
  }

  /** Repair a Daraja payout whose provider reference failed to persist. */
  async repairPayoutCorrelation(payoutId: string, providerRef: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/payouts/${payoutId}/correlation`, { provider_ref: providerRef }, options)
  }

  // ── Wholesale moderation ──

  async listPendingWholesaleStores(options?: RequestOptions): Promise<{ data: AdminWholesalePendingStore[] }> {
    return this.client.get<{ data: AdminWholesalePendingStore[] }>('/admin/wholesale/pending', undefined, options)
  }

  async verifyWholesaleStore(storeId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/wholesale/stores/${storeId}/verify`, undefined, options)
  }

  async unverifyWholesaleStore(storeId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/admin/wholesale/stores/${storeId}/unverify`, undefined, options)
  }

  /**
   * Wholesale applications by review state: `pending` (the queue, default) or `rejected` (refused,
   * with `review_note`). Supersedes {@link listPendingWholesaleStores}, which lists pending only.
   */
  async listWholesaleApplications(params?: { status?: 'pending' | 'rejected' }, options?: RequestOptions): Promise<{ data: AdminWholesalePendingStore[] }> {
    return this.client.get<{ data: AdminWholesalePendingStore[] }>('/admin/wholesale/pending', params as Record<string, string | number | boolean | undefined>, options)
  }

  /** Refuse a wholesale application. The reason is recorded and shown to the seller, who can resubmit. */
  async rejectWholesaleStore(storeId: string, reason: string, options?: RequestOptions): Promise<{ ok: true; review_status: 'rejected' }> {
    return this.client.post<{ ok: true; review_status: 'rejected' }>(`/admin/wholesale/stores/${encodeURIComponent(storeId)}/reject`, { reason }, options)
  }

  /**
   * Refuse a wholesale application with an overall reason, a note for each part that needs changing, or both.
   * The seller sees each part note on its part (`WholesaleApplication.review_part_notes`). With part notes only,
   * the overall reason is the notes joined in part order.
   */
  async rejectWholesaleApplication(storeId: string, input: RejectWholesaleApplicationInput, options?: RequestOptions): Promise<{ ok: true; review_status: 'rejected' }> {
    return this.client.post<{ ok: true; review_status: 'rejected' }>(`/admin/wholesale/stores/${encodeURIComponent(storeId)}/reject`, input, options)
  }
  // ── Broadcast ──

  async broadcast(input: { title: string; body: string; segment?: 'all' | 'sellers' | 'buyers' }, options?: RequestOptions): Promise<{ ok: true; segment: string; recipients: number }> {
    return this.client.post<{ ok: true; segment: string; recipients: number }>('/admin/broadcast', input, options)
  }
}
