import { APIClient } from '../client'
import type { CreateReviewInput, ReviewReply, ReviewableOrder, StoreReviewsPage, RequestOptions } from '../types'

export class ReviewsModule {
  constructor(private readonly client: APIClient) {}

  /**
   * List reviews for a store (public).
   */
  async list(storeId: string, page?: number, options?: RequestOptions): Promise<StoreReviewsPage> {
    return this.client.get<StoreReviewsPage>(
      `/listings/stores/${storeId}/reviews`,
      page !== undefined ? { page } : undefined,
      options
    )
  }

  /**
   * Create a review for a store (authenticated). `input.order_id` is required.
   *
   * @throws {APIError} `review_not_allowed` when the order is not the caller's delivered/completed
   *   purchase from this store, and `already_reviewed` when the order already has a review (one
   *   review per order, enforced atomically server-side).
   */
  async create(storeId: string, input: CreateReviewInput, options?: RequestOptions): Promise<{ id: string }> {
    return this.client.post<{ id: string }>(`/listings/stores/${storeId}/reviews`, input, options)
  }

  /**
   * Get orders eligible for review (delivered/completed, not yet reviewed).
   */
  async getReviewableOrders(storeId: string, options?: RequestOptions): Promise<{ data: ReviewableOrder[] }> {
    return this.client.get<{ data: ReviewableOrder[] }>(`/listings/stores/${storeId}/reviews/eligible`, undefined, options)
  }

  /**
   * Write the shop's one public reply to a review (1 to 1000 characters), or edit it within 24 hours
   * of first writing it. Shown as the shop's name. `store:reviews.reply`.
   *
   * Errors: 400 invalid_input; 403 store_forbidden; 404 not_found; 409 reply_locked (past 24 hours).
   */
  async reply(storeId: string, reviewId: string, body: string, options?: RequestOptions): Promise<ReviewReply> {
    return this.client.put<ReviewReply>(
      `/listings/stores/${encodeURIComponent(storeId)}/reviews/${encodeURIComponent(reviewId)}/reply`,
      { body },
      options
    )
  }
}
