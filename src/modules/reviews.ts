import { APIClient } from '../client'
import type { CreateReviewInput, OrderReviewState, OwnReview, ReviewListParams, ReviewReply, ReviewableOrder, ReviewableOrderState, StoreReviewsPage, RequestOptions, UpdateReviewInput } from '../types'

export class ReviewsModule {
  constructor(private readonly client: APIClient) {}

  /**
   * List reviews for a store (public), optionally filtered (a page number, or filters: one rating, with photos, a topic).
   * `total`, `avg_rating` and `rating_counts` are always over every review; `filtered_total` and `has_more` follow the filters.
   *
   * @throws {APIError} `400 invalid_input` for a bad filter.
   */
  async list(storeId: string, params?: number | ReviewListParams, options?: RequestOptions): Promise<StoreReviewsPage> {
    const filters: ReviewListParams = typeof params === 'number' ? { page: params } : params ?? {}
    const query: Record<string, string | number> = {}
    if (filters.page !== undefined) query.page = filters.page
    if (filters.rating !== undefined) query.rating = filters.rating
    if (filters.with_photos) query.with_photos = 1
    if (filters.topic) query.topic = filters.topic
    return this.client.get<StoreReviewsPage>(
      `/listings/stores/${storeId}/reviews`,
      Object.keys(query).length > 0 ? query : undefined,
      options
    )
  }

  /**
   * Create a review for a store (authenticated). `input.order_id` is required.
   *
   * @throws {APIError} `review_not_allowed` (with `reason`: `not_delivered_yet`, `in_dispute`, `refunded`, `cancelled` or
   *   `store_missing`) when the order is not the caller's delivered/completed
   *   purchase from this store, and `already_reviewed` when the order already has a review (one
   *   review per order, enforced atomically server-side), and `409 review_window_closed` (with `closed_at`) more
   *   than 30 days after the order was delivered. The answer says until when the review can be edited.
   */
  async create(storeId: string, input: CreateReviewInput, options?: RequestOptions): Promise<{ id: string; editable_until?: string }> {
    return this.client.post<{ id: string; editable_until?: string }>(`/listings/stores/${storeId}/reviews`, input, options)
  }

  /**
   * Change the caller's own review (stars, comment, photos) within 24 hours of sending it.
   *
   * Errors: 400 invalid_input, invalid_photo; 404 not_found (not the caller's, or removed); 409 review_locked (past 24 hours).
   */
  async updateReview(storeId: string, reviewId: string, input: UpdateReviewInput, options?: RequestOptions): Promise<{ review: OwnReview }> {
    return this.client.patch<{ review: OwnReview }>(
      `/listings/stores/${encodeURIComponent(storeId)}/reviews/${encodeURIComponent(reviewId)}`,
      input,
      options
    )
  }

  /**
   * Delete the caller's own review within 24 hours of sending it; its photos and the shop's reply go with it.
   *
   * Errors: 404 not_found; 409 review_locked (past 24 hours).
   */
  async deleteReview(storeId: string, reviewId: string, options?: RequestOptions): Promise<{ deleted: true }> {
    return this.client.delete<{ deleted: true }>(
      `/listings/stores/${encodeURIComponent(storeId)}/reviews/${encodeURIComponent(reviewId)}`,
      undefined,
      options
    )
  }

  /** The caller's review of one of their orders, until when the order can be reviewed, and whether it can be now. Errors: 404 not_found. */
  async getMyOrderReview(orderId: string, options?: RequestOptions): Promise<OrderReviewState> {
    return this.client.get<OrderReviewState>(`/listings/reviews/orders/${encodeURIComponent(orderId)}`, undefined, options)
  }

  /**
   * Get orders eligible for review (delivered/completed, not yet reviewed, delivered within the last 30 days), each
   * with `review_until`. `orders` lists every order of the caller with the shop, each with the `reason` it can or cannot
   * be reviewed (absent from a server that predates reasons).
   */
  async getReviewableOrders(storeId: string, options?: RequestOptions): Promise<{ data: ReviewableOrder[]; orders?: ReviewableOrderState[] }> {
    return this.client.get<{ data: ReviewableOrder[]; orders?: ReviewableOrderState[] }>(`/listings/stores/${storeId}/reviews/eligible`, undefined, options)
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
