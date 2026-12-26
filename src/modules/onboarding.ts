import { APIClient } from '../client'
import { AuthModule } from './auth'
import type {
  OnboardingState,
  OnboardingKind,
  PayoutNameCheckResult,
  StoreChecklist,
  HeldOrdersPage,
  HeldOrdersParams,
  SaveOnboardingDraftResult,
  SlugCheck,
  OpenRetailShopInput,
  OpenRetailShopOptions,
  OpenRetailShopResult,
  SaveWholesaleInput,
  SaveWholesaleResult,
  WholesaleApplication,
  RequestOptions,
} from '../types'

export class OnboardingModule {
  private readonly auth: AuthModule

  constructor(private readonly client: APIClient) {
    this.auth = new AuthModule(client)
  }

  /** Swap the stored session for a fresh one, so the next calls carry the roles just granted. */
  private async refreshSession(options?: RequestOptions): Promise<void> {
    const refreshToken = await this.client.getStoredRefreshToken()
    if (refreshToken) await this.auth.refresh({ refresh_token: refreshToken }, options)
  }

  /** The caller's onboarding state: kind, saved draft, checklist, identity level and any wholesale application. */
  async get(options?: RequestOptions): Promise<OnboardingState> {
    return this.client.get<OnboardingState>('/listings/onboarding', undefined, options)
  }

  /**
   * The setup checklist of a shop the caller is an active member of, for a team member's read-only view on Home.
   * It is the owning account's checklist, statuses only. A step behind a permission the caller's role lacks
   * (`payout` needs `store:earnings.read`, `identity` needs `store:store.close`) is left out. `404` for anyone who is
   * not an active member of the shop, and for an unknown shop.
   */
  async getStoreChecklist(storeId: string, options?: RequestOptions): Promise<StoreChecklist> {
    return this.client.get<StoreChecklist>(
      `/listings/onboarding/stores/${encodeURIComponent(storeId)}/checklist`,
      undefined,
      options,
    )
  }

  /**
   * The orders behind a shop's waiting money: each order whose payout is still pending, newest first, paginated
   * (pass `next_cursor` back as `cursor`). Needs an active member whose role grants `store:earnings.read`:
   * `404` for anyone who is not an active member and for an unknown shop, `403` without the permission.
   */
  async getHeldOrders(storeId: string, params?: HeldOrdersParams, options?: RequestOptions): Promise<HeldOrdersPage> {
    return this.client.get<HeldOrdersPage>(
      `/listings/onboarding/stores/${encodeURIComponent(storeId)}/held-orders`,
      params as Record<string, string | number | boolean | undefined> | undefined,
      options,
    )
  }

  /**
   * Save the draft for one kind of onboarding. The body is at most 16 KB and `data` holds only the
   * step's own fields; never send an ID number.
   */
  async saveDraft(
    kind: OnboardingKind,
    step: string,
    data: Record<string, unknown>,
    options?: RequestOptions,
  ): Promise<SaveOnboardingDraftResult> {
    return this.client.put<SaveOnboardingDraftResult>('/listings/onboarding/draft', { kind, step, data }, options)
  }

  /** Delete the saved draft of one kind. */
  async discardDraft(kind: OnboardingKind, options?: RequestOptions): Promise<void> {
    await this.client.delete<void>(`/listings/onboarding/draft?kind=${encodeURIComponent(kind)}`, undefined, options)
  }

  /** Check whether a shop link is free for a shop name. When it is taken, two alternatives come back. */
  async checkSlug(name: string, options?: RequestOptions): Promise<SlugCheck> {
    return this.client.get<SlugCheck>('/listings/onboarding/slug', { name }, options)
  }

  /**
   * Check the caller's default payout number against the legal name. matched means tier 1 was
   * reached; mismatch and 
o_source need a manual review; waiting_first_payout means the name
   * arrives with the first small payout. Safe to call again.
   */
  async checkPayoutName(options?: RequestOptions): Promise<PayoutNameCheckResult> {
    return this.client.post<PayoutNameCheckResult>('/listings/onboarding/payout-name-check', undefined, options)
  }
  /**
   * Open a retail shop. `idempotencyKey` is sent as the `Idempotency-Key` header, so a retry with the
   * same key returns the first result. When the answer has `refresh_required`, the session is
   * refreshed so the next calls carry the new role.
   *
   * Rejects with 409 `phone_unverified`, `slug_taken` (with `suggestions`), `is_wholesaler` or
   * `already_seller`, and 400 `invalid_input`.
   */
  async openRetailShop(
    input: OpenRetailShopInput,
    options: OpenRetailShopOptions & RequestOptions,
  ): Promise<OpenRetailShopResult> {
    const { idempotencyKey, ...requestOptions } = options
    const result = await this.client.post<OpenRetailShopResult>('/listings/onboarding/retail', input, {
      ...requestOptions,
      headers: { ...requestOptions.headers, 'Idempotency-Key': idempotencyKey },
    })
    if (result.refresh_required) await this.refreshSession(requestOptions)
    return result
  }

  /**
   * Save any part of the wholesale application. The first call creates the application and answers
   * with `refresh_required`, on which the session is refreshed. Later calls update it.
   *
   * Rejects with 409 `is_retail_seller` and 400 `invalid_input`.
   */
  async saveWholesale(input: SaveWholesaleInput, options?: RequestOptions): Promise<SaveWholesaleResult> {
    const result = await this.client.post<SaveWholesaleResult>('/listings/onboarding/wholesale', input, options)
    if (result.refresh_required) await this.refreshSession(options)
    return result
  }

  /**
   * Submit the wholesale application for review. A rejected application is resubmitted the same
   * way. Rejects with 422 `incomplete`, which carries `sections`.
   */
  async submitWholesale(options?: RequestOptions): Promise<WholesaleApplication> {
    return this.client.post<WholesaleApplication>('/listings/onboarding/wholesale/submit', undefined, options)
  }
}
