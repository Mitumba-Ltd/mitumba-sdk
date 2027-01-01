import { APIClient, APIError } from '../client'
import type { RequestOptions } from '../types'
import type {
  CancelCheckoutResponse,
  CheckoutRefusal,
  CheckoutRefusalCode,
  CreateCheckoutInput,
  CreateCheckoutResponse,
  CreateCrossBorderCheckoutInput,
  CreateCrossBorderCheckoutResponse,
  GetCheckoutResponse,
  QuoteCrossBorderInput,
  QuoteCrossBorderResponse,
} from '../types/checkouts'

const REFUSAL_CODES: ReadonlySet<CheckoutRefusalCode> = new Set<CheckoutRefusalCode>([
  'invalid_input',
  'empty_cart',
  'cannot_buy_own',
  'invalid_deliveries',
  'invalid_selection',
  'address_not_found',
  'idempotency_conflict',
  'listing_unavailable',
  'variant_unavailable',
  'below_minimum',
  'mixed_market_cart',
  'store_away',
  'market_not_active',
  'checkout_payment_in_progress',
  'delivery_quote_rejected',
  'address_region_invalid',
  'delivery_required',
  'delivery_quotes_unavailable',
  'cross_border_unavailable',
  'quote_not_found',
  'quote_expired',
  'quote_superseded',
  'quote_used',
  'quote_stale',
  'quote_mismatch',
  'rate_unavailable',
  'quote_failed',
])

/**
 * The checkout refusal carried by an error thrown from `checkouts.create`, or null when the error is
 * not one. The body is the server's own, so the refusal's details (such as `listings` for
 * `listing_unavailable`) are present.
 */
export function checkoutRefusal(error: unknown): CheckoutRefusal | null {
  if (!(error instanceof APIError)) return null
  const body = error.body
  if (typeof body !== 'object' || body === null) return null
  const code = (body as { error?: unknown }).error
  if (typeof code !== 'string' || !REFUSAL_CODES.has(code as CheckoutRefusalCode)) return null
  return body as CheckoutRefusal
}

export class CheckoutsModule {
  constructor(private readonly client: APIClient) {}

  /**
   * Create a checkout from the buyer's cart: one order per shop, each at the delivery quote picked
   * for it, held until the checkout's due-by. A retry with the same `idempotency_key` returns the
   * same checkout. A refusal throws an `APIError`; read it with `checkoutRefusal(error)`.
   */
  async create(input: CreateCheckoutInput, options?: RequestOptions): Promise<CreateCheckoutResponse> {
    return this.client.post<CreateCheckoutResponse>('/orders/checkout', input, options)
  }

  /**
   * Price the buyer's cart group by group. The pieces of each seller market are one group; a group of another market than the buyer's
   * gets a quote in the buyer's currency that holds for a short time (`expires_at`). Throws an `APIError` (404 `cross_border_unavailable`
   * while cross-border buying is off; 400, 409 or 422 with a code of `CrossBorderRefusalCode` or `CheckoutRefusalCode`).
   */
  async quoteCrossBorder(input: QuoteCrossBorderInput = {}, options?: RequestOptions): Promise<QuoteCrossBorderResponse> {
    return this.client.post<QuoteCrossBorderResponse>('/orders/checkout/cross-border/quotes', input, options)
  }

  /**
   * Check out one held quote: one checkout for that group, one order per shop, in the seller's market and currency, with what the buyer
   * pays in their own currency in `cross_border`. A retry with the same `idempotency_key` returns the same checkout, even after the quote
   * has run out. Pay it with `pay.payCrossBorderCheckout`. A refusal throws an `APIError`; read it with `checkoutRefusal(error)`.
   */
  async createCrossBorder(input: CreateCrossBorderCheckoutInput, options?: RequestOptions): Promise<CreateCrossBorderCheckoutResponse> {
    return this.client.post<CreateCrossBorderCheckoutResponse>('/orders/checkout/cross-border', input, options)
  }

  /** Read one of the buyer's checkouts. Anyone else gets a 404. */
  async get(checkoutId: string, options?: RequestOptions): Promise<GetCheckoutResponse> {
    return this.client.get<GetCheckoutResponse>(`/orders/checkouts/${encodeURIComponent(checkoutId)}`, undefined, options)
  }

  /**
   * Cancel one of the buyer's unpaid checkouts: its orders are cancelled and its items freed, while
   * the cart keeps them. Cancelling again answers the same. A refusal throws an `APIError` whose
   * `code` is a `CancelCheckoutRefusalCode`.
   */
  async cancel(checkoutId: string, options?: RequestOptions): Promise<CancelCheckoutResponse> {
    return this.client.post<CancelCheckoutResponse>(`/orders/checkouts/${encodeURIComponent(checkoutId)}/cancel`, undefined, options)
  }
}
