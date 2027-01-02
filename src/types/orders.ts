export const ORDER_STATUSES = [
  'created',
  'payment_pending',
  'paid',
  'seller_confirmed',
  'shipped',
  'delivered',
  'completed',
  'cancelled',
  'disputed',
] as const

export type OrderStatus = typeof ORDER_STATUSES[number]

export interface OrderEvent {
  id: string
  order_id: string
  actor: string // user ID or 'system'
  old_status: string
  new_status: string
  note: string | null
  created_at: string
}

export interface DeliveryAddress {
  label: string
  line1: string
  city: string
  county: string
  phone: string
}

/** Where an order's parcel is, derived from the parcel. The order `status` is unchanged. */
export const DELIVERY_STAGES = ['awaiting_handover', 'in_transit', 'at_destination', 'ready_for_collection', 'delivered'] as const
export type DeliveryStage = typeof DELIVERY_STAGES[number]

/** What the buyer is told about paying for an order. `retryable`: another attempt may be started. */
export const PAYMENT_STATES = ['none', 'pending', 'failed', 'cancelled', 'retryable', 'paid', 'expired'] as const
export type PaymentState = typeof PAYMENT_STATES[number]

export interface Order {
  id: string
  buyer_id: string
  seller_id: string
  listing_id: string
  amount: number
  delivery_fee: number
  total: number
  status: OrderStatus
  city_id: string
  created_at: string
  updated_at: string
  // Joined listing details
  listing_title: string | null
  listing_image_url: string | null
  listing_condition: string | null
  listing_size: string | null
  /** The shop that sells the order, or `null` for an order placed before shops. */
  store_id?: string | null
  /** The shop's name. */
  store_name?: string | null
  /** The shop's slug, for its public page. */
  store_slug?: string | null
  // Joined buyer details
  buyer_name: string | null
  /**
   * The buyer's county. Not sensitive — always returned to both parties, including to the seller
   * before payment (with `buyer_name`) while `buyer_phone`/`delivery_address` are withheld.
   * (Mitumba-Ltd/mitumba#321)
   */
  buyer_county: string | null
  /**
   * The buyer's phone. Visible to the buyer at any status. Visible to the seller **only** while
   * they are handing the parcel over — statuses `paid`, `seller_confirmed`, `shipped`,
   * `delivered` — and `null` for the seller otherwise (before payment, and on `completed`,
   * `cancelled`, or `disputed`). Before payment a seller sees only `buyer_name` and the delivery
   * `county`. (Mitumba-Ltd/mitumba#321)
   */
  buyer_phone: string | null
  /**
   * The buyer's delivery address. Same visibility rule as `buyer_phone`: always visible to the
   * buyer; visible to the seller only during the `paid`→`delivered` handover window, `null`
   * otherwise. (Mitumba-Ltd/mitumba#321)
   */
  delivery_address: DeliveryAddress | null
  events?: OrderEvent[]
  /** Where the parcel is; `null` without a parcel, or when it was returned, cancelled or lost. Absent from an older server. */
  delivery_stage?: DeliveryStage | null
  /** For the buyer only. Read-only: it never moves money. Absent from an older server and from a shop's view. */
  payment_state?: PaymentState
}

export interface CreateOrderInput {
  listing_id: string
}

export interface TransitionOrderInput {
  status: OrderStatus
  note?: string
}

export interface OrderHistoryParams {
  role?: 'buyer' | 'seller'
  store_id?: string
  page?: number
}

/** One line of an order, as previewed in order history. */
export interface OrderItemSummary {
  listing_id: string
  /** The listing's title, or `null` when the listing is gone. */
  title: string | null
  /** The listing's first photo, or `null` when it has none. */
  image_url: string | null
  quantity: number
  /** The options bought, e.g. `[{ label: 'Colour', value: 'Black' }]`; empty for a piece without options. */
  options?: Array<{ label: string; value: string }>
  /** The values joined, "Black / 42"; empty without options. */
  variant_label?: string
}

/** An order as listed by `GET /orders/history`. */
export interface OrderHistoryEntry extends Order {
  /** The order's first four lines, in cart order. */
  items: OrderItemSummary[]
  /** Every unit in the order, across all its lines. */
  item_count: number
  /** The checkout this order belongs to, or `null` for an order placed outside a checkout. */
  checkout_id: string | null
  /** That checkout's invoice number. */
  invoice_number: string | null
  /** With `role: 'seller'`: what the order needs next, from the shop's side. */
  next_step?: ShopNextStep
  /** With `role: 'seller'`: when the parcel is expected (ISO 8601), the handover plus the delivery quote's latest transit days. `null` once delivered, or without an estimate. */
  arrives_at?: string | null
  /** With `role: 'seller'`: when the payout reached the shop's destination. `null` until it has. */
  paid_out_at?: string | null
  /** With `role: 'seller'`: when the buyer's refund was sent. `null` until it was. */
  refunded_at?: string | null
}

/** Who an order is waiting on, from the shop's side. */
export type ShopHolder = 'shop' | 'courier' | 'buyer' | 'mitumba' | 'done'

/** The one next step of an order, from the shop's side. Open: an unknown step reads as waiting. */
export type KnownShopStep =
  | 'awaiting_payment'
  | 'confirm_available'
  | 'get_ready'
  | 'hand_over_counter'
  | 'drop_off'
  | 'await_collection'
  | 'mark_shipped'
  | 'in_transit'
  | 'buyer_window'
  | 'respond_dispute'
  | 'dispute_review'
  | 'parcel_problem'
  | 'completed'
  | 'cancelled'

export type ShopStep = KnownShopStep | (string & {})

export interface ShopNextStep {
  holder: ShopHolder
  step: ShopStep
  /** When the step must be done by (ISO 8601), or `null` when nothing is due. */
  deadline: string | null
}

/** A line of a settlement, signed, in minor units. */
export interface SettlementLine {
  /** e.g. `item`, `commission`, `commission_vat`, `deliver_for_me`, `counter_fare`. Open. */
  kind: string
  amount_minor: number
}

/** What the shop receives for an order. */
export interface ShopSettlement {
  currency: string
  lines: SettlementLine[]
  /** What the shop receives, in minor units. */
  receive_minor: number
  /** `true` once the payout exists and its lines are final; `false` for an estimate. */
  final: boolean
}

/** One line of an order, in full, on the shop's view of the order. */
export interface OrderItem {
  /** The order line's id, for `recordSent`. Only on the shop's view. */
  id?: string
  listing_id: string
  title: string | null
  image_url: string | null
  quantity: number
  /** The unit price, in whole units of the order's currency. */
  price: number
  /** The variant bought, or `null` for a line from before variants. */
  variant_id?: string | null
  /** The options bought, e.g. `[{ label: 'Colour', value: 'Black' }]`; empty for a piece without options. */
  options?: Array<{ label: string; value: string }>
  /** The values joined, "Black / 42"; empty without options. */
  variant_label?: string
  /** The shop's own code for the variant. Only on the shop's view. */
  sku?: string | null
  /** Whether the variant's first option value is the shop's choice. Only on the shop's view. */
  sellers_choice?: boolean
  /** What the shop recorded as sent for a seller's choice, or `null`. */
  sent_note: string | null
}

/** The fields the shop's view of an order adds (`GET /orders/:id` for the seller or a team member). */
export interface ShopOrderFields {
  /** Every line with the options bought. The buyer's view of `GET /orders/:id` has `items` too, without SKU codes. */
  items: OrderItem[]
  /** `null` for a cancelled order. */
  settlement: ShopSettlement | null
  next_step: ShopNextStep
  /** How the buyer paid and when it arrived. `null` before payment. */
  payment: ShopOrderPayment | null
  /** The commission as a share of the item price, frozen at checkout (`0.08` is 8%). `null` when no fees were charged. */
  commission_rate: number | null
  /** Where the shop's payouts go now (a masked label, never a number). `null` when none is set. */
  payout_to: ShopOrderPayoutTo | null
  /** Where the shop hands the parcel over, with its opening hours as text. `null` when the order has no such point. */
  pickup_point: ShopOrderPickupPoint | null
  /** When the parcel was handed over: the counter receipt time, else the first in-transit scan. `null` before. */
  handed_over_at: string | null
}

export interface ShopOrderPayment {
  method_type: 'mobile_money' | 'card' | null
  /** The mobile money network, e.g. `mpesa`. */
  network: string | null
  /** ISO time the payment arrived. */
  paid_at: string
}

export interface ShopOrderPayoutTo {
  /** e.g. `mpesa_mobile`. */
  method: string
  /** e.g. `M-Pesa`. */
  method_name: string
  /** Masked, e.g. `M-Pesa 0712 ••• 345`. */
  label: string
  /** `cooling_off`: added recently and not usable for a payout yet. */
  state: 'active' | 'cooling_off'
}

export interface ShopOrderPickupPoint {
  name: string
  address: string | null
  /** Opening hours as text, e.g. `Mon-Sat 7:00-19:00`. */
  opening_hours: string | null
}

/** Why the shop cancels a paid order. */
export type ShopCancelReason = 'sold_elsewhere' | 'damaged' | 'other'

export interface CancelOrderInput {
  reason: ShopCancelReason
  /** Shown to the buyer, up to 500 characters. */
  note?: string
}

export interface CancelOrderResult {
  order_id: string
  status: 'cancelled'
  /** What the buyer is owed back, in whole units. */
  refund: { id: string; amount: number; currency: string; status: 'pending' | 'sent' | 'failed' }
  /** When this cancellation paused the shop, the pause's end; otherwise `null`. */
  shop_paused_until: string | null
}

/** Which document an order has: its invoice while it awaits payment, its receipt once it is paid. */
export type OrderDocumentKind = 'invoice' | 'receipt'

/** An order's invoice or receipt, as a PDF. Every order of one checkout has the same document. */
export interface OrderDocument {
  kind: OrderDocumentKind
  /** The name to save it under, e.g. Mitumba-Receipt-RCT-20261110-C0FFEE00.pdf. */
  filename: string
  /** The PDF (application/pdf). */
  blob: Blob
}

/** What `PUT /orders/:id/items/:itemId/sent` answers. */
export interface RecordSentResult {
  item_id: string
  sent_note: string | null
}

// ── Buyer returns ─────────────────────────────────────────────────────────────────────────────────────

export const RETURN_REASONS = ['wrong_item', 'damaged', 'not_as_described', 'size', 'changed_mind'] as const
export type ReturnReason = typeof RETURN_REASONS[number]

/**
 * `requested`, then the shop approves (`approved`) or declines (`declined`); the buyer can cancel (`cancelled`).
 * `refund_pending` is the hand-off to the refund queue once the shop has the piece (or waived it); `refunded` is the refund sent.
 */
export type ReturnStatus = 'requested' | 'approved' | 'declined' | 'cancelled' | 'refund_pending' | 'refunded'

/** Whether a line can go back, and if not, why. */
export type ReturnVerdict = 'returnable' | 'not_delivered' | 'returns_not_accepted' | 'window_closed' | 'order_disputed' | 'already_requested' | 'already_returned'

export interface ReturnOptionLine {
  item_id: string
  listing_id: string
  title: string | null
  quantity: number
  options: Array<{ label: string; value: string }>
  variant_label: string
  image_url: string | null
  /** What the whole line refunds: whole units of `currency_code`. The delivery fee is not returned. */
  refund_amount: number
  currency_code: string
  returnable: boolean
  verdict: ReturnVerdict
  /** The line's live or refunded return. */
  return_id: string | null
}

/** What can be returned from an order, and until when. */
export interface ReturnOptions {
  order_id: string
  accepts_returns: boolean
  /** The shop's window in days (3, 7 or 14; 7 by default), counted from delivery. */
  window: { days: number; delivered_at: string | null; ends_at: string | null }
  reasons: ReturnReason[]
  data: ReturnOptionLine[]
}

export interface CreateReturnInput {
  order_id: string
  /** The order line (`items[].id` of the order). */
  item_id: string
  /** Defaults to the whole line. */
  quantity?: number
  reason: ReturnReason
  /** Up to 1000 characters. */
  note?: string
  /** Up to 5 private document ids, uploaded as dispute evidence of this order first. */
  photos?: string[]
}

export interface Return {
  id: string
  order_id: string
  status: ReturnStatus
  reason: ReturnReason
  note: string | null
  /** Private document ids; read each with `documents.getLink`. */
  photos: string[]
  item: {
    id: string
    listing_id: string
    title: string | null
    quantity: number
    ordered_quantity: number
    image_url: string | null
    options: Array<{ label: string; value: string }>
    variant_label: string
  }
  shop: { id: string; name: string | null; slug: string | null }
  refund: {
    amount: number
    currency_code: string
    market_code: string
    /** `pending` once handed to the refund queue, `sent` once refunded. */
    state: 'none' | 'pending' | 'sent'
    requested_at: string | null
    refunded_at: string | null
  }
  window: { days: number; ends_at: string }
  /** The shop's reason for declining, or its note on approving. */
  shop_message: string | null
  /** Approved without the piece coming back. */
  return_waived: boolean
  responded_at: string | null
  received_at: string | null
  created_at: string
  updated_at: string
}

export interface ListReturnsParams {
  status?: ReturnStatus
  /** From the previous page's `next_cursor`. */
  cursor?: string
  /** 1 to 50. Default 20. */
  limit?: number
}

export interface ReturnsPage {
  /** Newest first. */
  data: Return[]
  next_cursor: string | null
}

/** The answer to a change of a return: the return as it now stands. */
export interface ReturnAnswer {
  ok: true
  return: Return
}

export interface RespondToReturnInput {
  decision: 'approve' | 'decline'
  /** Required to decline: the buyer reads it. Up to 1000 characters. */
  message?: string
  /** With `approve`: refund without the piece coming back. */
  skip_return?: boolean
}
