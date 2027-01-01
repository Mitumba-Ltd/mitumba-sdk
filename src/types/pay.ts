import type { OrderStatus } from './orders'
import type { BaleOrderStatus } from './wholesale'

export interface StkPushInput {
  order_id: string
  phone: string // format: +254XXXXXXXXX
}

export type MpesaInput = StkPushInput

export interface StkPushResponse {
  payment_id: string
  provider: string
}

export interface PaystackInput {
  order_id: string
  email: string
}

export interface PaystackInitResponse {
  access_code: string
  authorization_url: string
  reference: string
}

export const PAYMENT_STATUSES = ['initiated', 'funded', 'failed', 'refunded', 'cancelled'] as const
export type PaymentStatus = typeof PAYMENT_STATUSES[number]

export interface PaymentStatusResponse {
  id: string
  status: PaymentStatus
  total: number
}

export type KnownPaymentProvider =
  | 'daraja'
  | 'intasend'
  | 'paystack'
  | 'airtel'

export type ProviderId = KnownPaymentProvider | (string & {})

export type PaymentProvider = ProviderId

export type CheckoutPaymentMethod =
  | { type: 'mobile_money'; phone: string }
  | { type: 'card' }

/** Pay a cross-border checkout: mobile money only, from a number in the buyer's own market. */
export interface PayCrossBorderCheckoutInput {
  checkout_id: string
  /** One per buyer intent. A retry with the same key and request returns the same attempt. */
  idempotency_key: string
  method: { type: 'mobile_money'; /** The wallet the buyer pays from, as the market lists it. */ network: string; /** E.164, a number of the buyer's market. */ phone: string }
}

/** The answer to `pay.payCrossBorderCheckout`: the attempt and what to do next, as for any checkout payment. */
export interface PayCrossBorderCheckoutResponse {
  version: 1
  checkout_id: string
  attempt: { id: string; sequence: number; provider: ProviderId; status: 'initiated' }
  next_action: CheckoutNextAction
}

export interface InitiateCheckoutInput {
  order_id: string
  idempotency_key: string
  method: CheckoutPaymentMethod
}

export type CheckoutNextAction =
  | { type: 'await_confirmation' }
  | { type: 'redirect'; url: string; expires_at: string | null }

export interface InitiateCheckoutResponse {
  version: 1
  order_id: string
  attempt: {
    id: string
    sequence: number
    provider: ProviderId
    status: 'initiated'
  }
  next_action: CheckoutNextAction
}

export type PaymentAttemptStatus = 'initiated' | 'funded' | 'failed' | 'refunded' | 'cancelled'

export type CheckoutStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded'

export type CheckoutOrder =
  | { type: 'retail'; status: OrderStatus }
  | { type: 'bale'; status: BaleOrderStatus }

export interface CheckoutStatusResponse {
  version: 1
  order_id: string
  order: CheckoutOrder
  checkout_status: CheckoutStatus
  terminal: boolean
  retryable: boolean
  amount: {
    /** The ISO 4217 code of `minor_units`: the order's currency, or for a cross-border checkout the buyer's own. */
    currency: string
    minor_units: number
  }
  latest_attempt: {
    id: string
    sequence: number
    provider: PaymentProvider
    status: PaymentAttemptStatus
    terminal: boolean
    created_at: string
    updated_at: string
  } | null
  attempt_count: number
  order_updated_at: string
  status_updated_at: string
  server_time: string
  poll_after_ms: number
}

// ── A buyer's payments and refunds by month ───────────────────────────────────────────────────────────

export interface ListPaymentsParams {
  /** `YYYY-MM`, in UTC. Defaults to the current month. */
  month?: string
  /** From the previous page's `next_cursor`. */
  cursor?: string
  /** 1 to 50. Default 20. */
  limit?: number
  /** Only this market's payments and refunds, for example `KE`. */
  market?: string
}

/** A payment that moved money, as the buyer sees it: the method and network, never the provider. */
export interface PaymentEntry {
  kind: 'payment'
  id: string
  /** ISO 8601. */
  at: string
  /** Whole units of `currency_code`. */
  amount: number
  /** The payment's own currency. */
  currency_code: string
  market_code: string
  /** `refunded` once the order was refunded. */
  status: 'funded' | 'refunded'
  method_type: 'mobile_money' | 'card' | null
  network: string | null
  receipt: { id: string; number: string } | null
  /** An order paid on its own. */
  order_id: string | null
  /** A checkout paid as a whole. */
  checkout_id: string | null
  invoice_number: string | null
}

export type PaymentRefundReason = 'shop_cancelled' | 'handover_missed' | 'dispute_refund' | 'dispute_partial_refund'

/** A refund owed to or sent to the buyer. */
export interface RefundEntry {
  kind: 'refund'
  id: string
  at: string
  amount: number
  currency_code: string
  market_code: string
  /** A refund the payment rails refused reads as `pending`: it is still owed. */
  status: 'pending' | 'sent'
  reason: PaymentRefundReason
  order_id: string
  payment_id: string
}

export interface PaymentsPage {
  month: string
  /** Newest first. */
  data: Array<PaymentEntry | RefundEntry>
  /** `null` on the last page. */
  next_cursor: string | null
}

/** A month's totals in one currency of one market. Amounts in different currencies are never added. */
export interface PaymentMonthTotal {
  currency_code: string
  market_code: string
  /** Payments that moved money (funded, or refunded since). */
  paid: number
  payments: number
  /** Refunds sent. */
  refunded: number
  /** Refunds still owed back. */
  refund_pending: number
  refunds: number
  /** `paid - refunded - refund_pending`. */
  net: number
}

export interface PaymentMonthTotals {
  month: string
  totals: PaymentMonthTotal[]
  /** The months, newest first (up to 36), in which the buyer has a payment or refund. */
  months: string[]
}
