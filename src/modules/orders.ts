import { APIClient } from '../client'
import type { CancelOrderInput, CreateReturnInput, ListReturnsParams, RespondToReturnInput, Return, ReturnAnswer, ReturnOptions, ReturnsPage, CancelOrderResult, CreateOrderInput, Order, OrderDocument, OrderEvent, OrderHistoryEntry, OrderHistoryParams, OrderStatus, RecordSentResult, ShopOrderFields, TransitionOrderInput, RequestOptions } from '../types'

/** The file name in a Content-Disposition header: the RFC 5987 filename* form first, then filename. */
function dispositionFilename(header: string | null): string | null {
  if (!header) return null
  const extended = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header)
  if (extended?.[1]) {
    try {
      return decodeURIComponent(extended[1].trim())
    } catch {
      // A malformed encoding: fall back to the plain filename.
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/.exec(header)
  return plain?.[1]?.trim() || null
}

export class OrdersModule {
  constructor(private readonly client: APIClient) {}

  /**
   * Create a new order from a listing.
   */
  async create(input: CreateOrderInput, options?: RequestOptions): Promise<{ order_id: string; total: number; delivery_fee: number }> {
    return this.client.post<{ order_id: string; total: number; delivery_fee: number }>('/orders', input, options)
  }

  /**
   * Get full details of an order, including its event timeline. For the shop (the seller, or a team
   * member who may read orders) it also carries `items`, `settlement` and `next_step`.
   */
  async getById(id: string, options?: RequestOptions): Promise<Order & { events: OrderEvent[] } & Partial<ShopOrderFields>> {
    return this.client.get<Order & { events: OrderEvent[] } & Partial<ShopOrderFields>>(`/orders/${id}`, undefined, options)
  }

  /**
   * Shop: cancel a paid order it cannot fulfil, before its parcel is ready. The buyer is refunded in
   * full. The owner or a team member who may cancel orders.
   *
   * Errors: 400 invalid_input; 403 store_forbidden; 404 not_found; 409 order_not_cancellable,
   * parcel_ready, not_refundable, conflict (reload and retry).
   */
  async cancel(id: string, input: CancelOrderInput, options?: RequestOptions): Promise<CancelOrderResult> {
    return this.client.post<CancelOrderResult>(`/orders/${encodeURIComponent(id)}/cancel`, input, options)
  }

  /**
   * Shop: record what was sent for a line the buyer left to the shop's choice. `null` clears the note.
   * Only for a line whose variant's first option value is seller's choice, and only before the parcel
   * leaves the shop's hands. Needs the permission to act on orders (the owner or a team member).
   *
   * Errors: 400 invalid_input (note is 1 to 120 characters, trimmed); 403 store_forbidden; 404 not_found;
   * 409 not_sellers_choice, order_moved_on.
   */
  async recordSent(orderId: string, itemId: string, note: string | null, options?: RequestOptions): Promise<RecordSentResult> {
    return this.client.put<RecordSentResult>(`/orders/${encodeURIComponent(orderId)}/items/${encodeURIComponent(itemId)}/sent`, { note }, options)
  }
  /**
   * Transition the status of an order.
   */
  async transition(id: string, input: TransitionOrderInput, options?: RequestOptions): Promise<{ ok: boolean; status: OrderStatus }> {
    return this.client.post<{ ok: boolean; status: OrderStatus }>(`/orders/${id}/transition`, input, options)
  }

  /**
   * Get an order's invoice or receipt as a PDF: its receipt once it is paid, its invoice while it awaits
   * payment. Buyer only. Every order of one checkout returns the same document.
   *
   * Errors: 404 document_not_found when the order has no document to show.
   */
  async getDocument(id: string, options?: RequestOptions): Promise<OrderDocument> {
    const file = await this.client.getFile(`/orders/${encodeURIComponent(id)}/document`, undefined, options)
    const kind = file.headers.get('X-Mitumba-Document') === 'receipt' ? 'receipt' : 'invoice'
    return {
      kind,
      filename: dispositionFilename(file.headers.get('Content-Disposition')) ?? `Mitumba-${id}.pdf`,
      blob: file.blob,
    }
  }

  /**
   * Get the order history for the current authenticated user. Each entry carries the order's first
   * four items and its unit count. With `role: 'seller'`, only orders that have been paid are listed.
   */
  async getHistory(params?: OrderHistoryParams, options?: RequestOptions): Promise<{ data: OrderHistoryEntry[]; page: number; page_size: number }> {
    return this.client.get<{ data: OrderHistoryEntry[]; page: number; page_size: number }>(
      '/orders/history',
      params as unknown as Record<string, string | number | boolean | undefined>,
      options
    )
  }

  // ── Returns ──

  /**
   * What can be returned from one of the caller's orders: each line with its refund and whether it can go back (and if not,
   * why), and the shop's return window.
   *
   * @throws {APIError} `404 not_found`.
   */
  async getReturnOptions(orderId: string, options?: RequestOptions): Promise<ReturnOptions> {
    return this.client.get<ReturnOptions>(`/orders/returns/order/${encodeURIComponent(orderId)}`, undefined, options)
  }

  /**
   * Ask to return a line of a delivered order, within the shop's window. The refund is the line's price times the quantity.
   *
   * @throws {APIError} `400 invalid_input`, `invalid_photo`; `404 not_found`; `409 not_delivered`, `order_disputed`, `already_requested`
   *   (with `return_id`), `already_returned`, `returns_not_accepted`, `window_closed` (with `window_ends_at`).
   */
  async createReturn(input: CreateReturnInput, options?: RequestOptions): Promise<{ return: Return }> {
    return this.client.post<{ return: Return }>('/orders/returns', input, options)
  }

  /** The caller's returns, newest first. Page with `next_cursor`. */
  async listReturns(params?: ListReturnsParams, options?: RequestOptions): Promise<ReturnsPage> {
    return this.client.get<ReturnsPage>('/orders/returns', returnsQuery(params), options)
  }

  /** One return, for its buyer or its shop's team. @throws {APIError} `404 not_found`. */
  async getReturn(id: string, options?: RequestOptions): Promise<{ return: Return }> {
    return this.client.get<{ return: Return }>(`/orders/returns/${encodeURIComponent(id)}`, undefined, options)
  }

  /**
   * Cancel a return that is `requested` or `approved`. Repeating it returns the cancelled return.
   *
   * @throws {APIError} `404 not_found`; `409 return_not_cancellable`.
   */
  async cancelReturn(id: string, options?: RequestOptions): Promise<ReturnAnswer> {
    return this.client.post<ReturnAnswer>(`/orders/returns/${encodeURIComponent(id)}/cancel`, undefined, options)
  }

  /** A shop's returns, newest first: the owner, or a member who may read orders. @throws {APIError} `404 not_found`. */
  async listShopReturns(storeId: string, params?: ListReturnsParams, options?: RequestOptions): Promise<ReturnsPage> {
    return this.client.get<ReturnsPage>(`/orders/returns/store/${encodeURIComponent(storeId)}`, returnsQuery(params), options)
  }

  /**
   * Shop: approve or decline a requested return (the owner, or a member who may cancel orders). Declining needs a message.
   * Repeating the same answer returns the return; the opposite answer is refused.
   *
   * @throws {APIError} `400 invalid_input`; `404 not_found`; `409 return_not_open`, `return_changed`.
   */
  async respondToReturn(id: string, input: RespondToReturnInput, options?: RequestOptions): Promise<ReturnAnswer> {
    return this.client.post<ReturnAnswer>(`/orders/returns/${encodeURIComponent(id)}/respond`, input, options)
  }

  /**
   * Shop: the piece is back (the owner, or a member who may fulfil or cancel orders). The return becomes `refund_pending`, which
   * hands it to the refund queue. Repeating it returns the return.
   *
   * @throws {APIError} `404 not_found`; `409 return_not_approved`, `return_changed`.
   */
  async markReturnReceived(id: string, options?: RequestOptions): Promise<ReturnAnswer> {
    return this.client.post<ReturnAnswer>(`/orders/returns/${encodeURIComponent(id)}/received`, undefined, options)
  }
}

function returnsQuery(params: ListReturnsParams | undefined): Record<string, string | number> | undefined {
  const query: Record<string, string | number> = {}
  if (params?.status !== undefined) query.status = params.status
  if (params?.cursor !== undefined) query.cursor = params.cursor
  if (params?.limit !== undefined) query.limit = params.limit
  return Object.keys(query).length > 0 ? query : undefined
}
