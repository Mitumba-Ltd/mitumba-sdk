import type { MarketRefusalCode } from './markets'
/** An amount in a currency's minor units (cents for KES). */
export interface CheckoutMoney {
  currency: string
  minor_units: number
}

export interface CreateCheckoutInput {
  /** One of the buyer's saved addresses. */
  address_id: string
  /** One per buyer intent, 8 to 128 characters. A retry with the same key returns the same checkout. */
  idempotency_key: string
  /** Exactly one per shop being ordered from: the delivery quote picked for that shop. */
  deliveries: Array<{ store_id: string; quote_id: string }>
  /**
   * The cart lines to order, by listing id (1 to 200). Every other line stays in the cart, and
   * `deliveries` covers only the shops of these lines. Omitted: the whole cart.
   */
  listing_ids?: string[]
}

export type CheckoutState = 'awaiting_payment' | 'paid' | 'expired' | 'cancelled'

/** One shop's order within a checkout. */
export interface CheckoutShopOrder {
  order_id: string
  /** The short number the buyer sees for the order (the first 8 characters of its id, upper case). Absent from an older server. */
  order_number?: string
  store_id: string
  /** The shop's name; null when the shop no longer exists. Absent from an older server. */
  store_name?: string | null
  items_total: CheckoutMoney
  delivery_fee: CheckoutMoney
  /** The buyer protection fee (BPF) on this shop's order; zero when none. */
  bpf: CheckoutMoney
  /** What the buyer pays for this shop's order: items + delivery + BPF. */
  total: CheckoutMoney
}

/** One cart submission, holding one order per shop. */
export interface Checkout {
  id: string
  invoice_number: string
  status: CheckoutState
  market_code: string
  items_total: CheckoutMoney
  delivery_total: CheckoutMoney
  /** The BPF across every shop's order; zero when none. */
  bpf_total: CheckoutMoney
  /** What the buyer pays: items + delivery + BPF. */
  total: CheckoutMoney
  /** Payment due-by (ISO 8601). */
  due_at: string
  created_at: string
  orders: CheckoutShopOrder[]
}

export interface CreateCheckoutResponse {
  checkout: Checkout
  order_ids: string[]
  count: number
}

export interface GetCheckoutResponse {
  checkout: Checkout
  /** Present for a cross-border checkout: what the buyer pays in their own currency. */
  cross_border?: CrossBorderCharge
}

/** `checkouts.cancel` answers the cancelled checkout. */
export type CancelCheckoutResponse = GetCheckoutResponse

/**
 * Why a cancel was refused: `checkout_payment_in_progress` (409) while a payment prompt is in flight,
 * `checkout_not_cancellable` (409) once the checkout is paid or expired, `not_found` (404) otherwise.
 */
export type CancelCheckoutRefusalCode = 'checkout_payment_in_progress' | 'checkout_not_cancellable' | 'not_found'

/** Why a checkout was refused: the error body, keyed by `error`. */
export type CheckoutRefusal =
  | { error: 'invalid_input' | 'empty_cart' | 'cannot_buy_own' | 'invalid_deliveries' | 'invalid_selection' }
  | { error: 'address_not_found' }
  | { error: 'idempotency_conflict' }
  | { error: 'listing_unavailable'; listings: Array<{ listing_id: string; variant_id?: string; available: number }> }
  /** A line's variant is not on sale; `variant_id` is null when the line's variant no longer exists. */
  | { error: 'variant_unavailable'; lines: Array<{ listing_id: string; variant_id: string | null }> }
  /** A line is under its variant's minimum order. */
  | { error: 'below_minimum'; lines: Array<{ listing_id: string; variant_id: string; minimum: number }> }
  | { error: 'mixed_market_cart' | 'market_not_active' }
  /** The market of the cart's city or shops could not be resolved (422), or is not supported yet (409). */
  | { error: MarketRefusalCode }
  /** A shop in the cart is away, or paused after cancellations: each shop, why, and when it takes orders again. */
  | { error: 'store_away'; stores: Array<{ store_id: string; reason: 'store_away' | 'store_paused'; until: string }> }
  | { error: 'checkout_payment_in_progress'; checkout_id: string }
  | { error: 'delivery_quote_rejected'; store_id: string | null; reason: string }
  | { error: 'address_region_invalid' }
  | { error: 'delivery_required'; store_ids: string[] }
  | { error: 'delivery_quotes_unavailable' }
  | { error: CrossBorderRefusalCode }

export type CheckoutRefusalCode = CheckoutRefusal['error']

// ── Cross-border checkout (a buyer in one market buying pieces from a seller in another) ───────────────────

/** A cart group priced in the buyer's currency. The seller's amount is fixed in the seller's currency; the buyer's is converted once and rounded up. */
export interface CrossBorderQuote {
  id: string
  buyer: CheckoutMoney
  /** The buyer's major units per one seller major unit, in millionths. */
  rate_micros: number
  /** Mitumba's conversion margin in basis points, already in `buyer`. */
  margin_bps: number
  quoted_at: string
  /** The quote holds until then. A checkout from it is never payable after it. */
  expires_at: string
}

/** One cart line of a quoted group, with its amount in the seller's currency and in the buyer's. */
export interface CrossBorderLine {
  listing_id: string
  quantity: number
  /** The line in the seller's currency (price x quantity): the 'seller price' a cart line shows. */
  seller: CheckoutMoney
  /**
   * The line in the buyer's currency. The group's converted total is shared across its lines by largest remainder in whole minor units, so
   * the buyer amounts of a group sum exactly to `quote.buyer.minor_units`. For a group with no quote, equal to `seller`.
   */
  buyer: CheckoutMoney
}

/** One seller market's part of the cart. */
export interface CrossBorderGroup {
  seller_market: string
  /** False for the buyer's own market: priced as always, no quote. */
  cross_border: boolean
  listing_ids: string[]
  /** The group's lines in cart order. */
  lines: CrossBorderLine[]
  /** The group's item total in the seller's currency. */
  seller: CheckoutMoney
  quote: CrossBorderQuote | null
}

export interface QuoteCrossBorderInput {
  /** Quote only these cart lines (1 to 100). Omitted: the whole cart. */
  listing_ids?: string[]
}

export interface QuoteCrossBorderResponse {
  buyer_market: string
  groups: CrossBorderGroup[]
}

/** Check out one held quote: the pieces of that group, one order per shop. */
export interface CreateCrossBorderCheckoutInput {
  quote_id: string
  /** One of the buyer's saved addresses, in the buyer's own market. */
  address_id: string
  idempotency_key: string
  deliveries: Array<{ store_id: string; quote_id: string }>
}

/** What the buyer pays for a cross-border checkout, in their own currency, and each order's share of it. */
export interface CrossBorderCharge {
  quote_id: string
  buyer_total: CheckoutMoney
  rate_micros: number
  margin_bps: number
  quote_expires_at: string
  orders: Array<{ order_id: string; buyer_amount: CheckoutMoney }>
}

export interface CreateCrossBorderCheckoutResponse {
  /** In the seller's market and currency, as for any checkout. */
  checkout: Checkout
  cross_border: CrossBorderCharge
  order_ids: string[]
  count: number
}

/** Why a cross-border quote or checkout was refused (the error body's `error`), besides the checkout refusals. */
export type CrossBorderRefusalCode =
  | 'cross_border_unavailable'
  | 'quote_not_found'
  | 'quote_expired'
  | 'quote_superseded'
  | 'quote_used'
  | 'quote_stale'
  | 'quote_mismatch'
  | 'rate_unavailable'
  | 'quote_failed'
