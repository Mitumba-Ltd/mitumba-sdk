import { APIClient } from '../client'
import type { DeclineDisputeOfferInput, Dispute, DisputeList, DisputeMutationAnswer, DisputeOfferAnswer, ReviseDisputeOfferInput, RaiseDisputeInput, RespondDisputeInput, ResolveDisputeInput, DisputeListParams, RequestOptions } from '../types'

export class DisputesModule {
  constructor(private readonly client: APIClient) {}

  /**
   * Raise a dispute on an order (buyer). An order is reported once: after a withdrawn or settled case, `409 dispute_already_reported`.
   * Pass `idempotencyKey` in the options to make a lost answer repeatable.
   */
  async raise(orderId: string, input: RaiseDisputeInput, options?: RequestOptions): Promise<{ dispute_id: string; status: 'open' } & DisputeMutationAnswer> {
    return this.client.post<{ dispute_id: string; status: 'open' } & DisputeMutationAnswer>(`/orders/${orderId}/dispute`, input, options)
  }

  /**
   * Every case of an order, newest first. An order can be reported once, so this is one case for an order reported
   * since, and possibly more for an older order. Only the parties to each case and operators read it.
   */
  async listForOrder(orderId: string, options?: RequestOptions): Promise<DisputeList> {
    return this.client.get<DisputeList>(`/orders/${encodeURIComponent(orderId)}/disputes`, undefined, options)
  }

  /** Get the latest dispute for a specific order. */
  async getForOrder(orderId: string, options?: RequestOptions): Promise<Dispute> {
    return this.client.get<Dispute>(`/orders/${orderId}/dispute`, undefined, options)
  }

  /** Get a dispute by ID. */
  async get(disputeId: string, options?: RequestOptions): Promise<Dispute> {
    return this.client.get<Dispute>(`/orders/disputes/${disputeId}`, undefined, options)
  }

  /** Add evidence to a dispute. */
  async addEvidence(disputeId: string, input: { type: 'image' | 'text'; content: string }, options?: RequestOptions): Promise<{ ok: true } & DisputeMutationAnswer> {
    return this.client.post<{ ok: true } & DisputeMutationAnswer>(`/orders/disputes/${disputeId}/evidence`, input, options)
  }

  /** Escalate a dispute to admin review (buyer). */
  async escalate(disputeId: string, options?: RequestOptions): Promise<{ ok: true; status: 'under_review' } & DisputeMutationAnswer> {
    return this.client.post<{ ok: true; status: 'under_review' } & DisputeMutationAnswer>(`/orders/disputes/${disputeId}/escalate`, undefined, options)
  }

  /**
   * Withdraw a dispute (buyer). Final: the order completes and cannot be reported again. Only while the case is `open` or
   * `seller_responded`. Errors: 409 `case_under_review`.
   */
  async withdraw(disputeId: string, options?: RequestOptions): Promise<{ ok: true; status: 'withdrawn' } & DisputeMutationAnswer> {
    return this.client.post<{ ok: true; status: 'withdrawn' } & DisputeMutationAnswer>(`/orders/disputes/${disputeId}/withdraw`, undefined, options)
  }

  /**
   * Respond to a dispute (seller). A contest needs a non-blank `message` or evidence.
   * Errors: 422 `contest_needs_substance`; 409 `case_under_review`.
   */
  async respond(disputeId: string, input: RespondDisputeInput, options?: RequestOptions): Promise<{ ok: true; status?: string; voluntary?: boolean } & DisputeMutationAnswer> {
    return this.client.post<{ ok: true; status?: string; voluntary?: boolean } & DisputeMutationAnswer>(`/orders/disputes/${disputeId}/respond`, input, options)
  }

  /**
   * Accept the shop's offer (buyer). The dispute settles as a refund (`resolved_refund`) or a partial refund
   * (`resolved_partial`). Final and idempotent: repeating it returns 200 with the current state.
   *
   * Errors: 403 forbidden; 409 no_offer, offer_declined, case_not_answerable, dispute_settlement_conflict.
   */
  async acceptOffer(disputeId: string, options?: RequestOptions): Promise<DisputeOfferAnswer> {
    return this.client.post<DisputeOfferAnswer>(`/orders/disputes/${encodeURIComponent(disputeId)}/offer/accept`, undefined, options)
  }

  /**
   * Decline the shop's offer (buyer), with an optional reason and note. The dispute stays open: while the shop may still
   * revise it stays `seller_responded` (`offer.revisable`); when the offer was a full refund, or was already revised, the
   * same call moves it to `under_review`. Idempotent: repeating it returns the current state.
   *
   * Errors: 400 invalid_input; 403 forbidden; 409 no_offer, offer_accepted, case_not_answerable, dispute_offer_conflict.
   */
  async declineOffer(disputeId: string, input?: DeclineDisputeOfferInput, options?: RequestOptions): Promise<DisputeOfferAnswer> {
    return this.client.post<DisputeOfferAnswer>(`/orders/disputes/${encodeURIComponent(disputeId)}/offer/decline`, input, options)
  }

  /**
   * Revise a declined offer (shop), once: a higher partial amount below the disputed amount, or a full refund. The buyer
   * answers it as a new offer. Repeating the same revision returns the current state.
   *
   * Errors: 400 invalid_input; 403 forbidden; 409 no_offer, offer_not_declined, revision_not_allowed, case_not_answerable,
   * dispute_offer_revision_conflict.
   */
  async reviseOffer(disputeId: string, input: ReviseDisputeOfferInput, options?: RequestOptions): Promise<DisputeOfferAnswer> {
    return this.client.post<DisputeOfferAnswer>(`/orders/disputes/${encodeURIComponent(disputeId)}/offer/revise`, input, options)
  }

  /** List all disputes (admin). */
  async list(params?: DisputeListParams, options?: RequestOptions): Promise<{ data: Dispute[]; page: number; page_size: number }> {
    return this.client.get<{ data: Dispute[]; page: number; page_size: number }>(
      '/orders/disputes',
      params as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  /** Resolve a dispute (admin). */
  async resolve(disputeId: string, input: ResolveDisputeInput, options?: RequestOptions): Promise<{ ok: true; status: string; sti_impact: number }> {
    return this.client.post<{ ok: true; status: string; sti_impact: number }>(`/orders/disputes/${disputeId}/resolve`, input, options)
  }
}
