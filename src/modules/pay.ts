import { APIClient } from '../client'
import type {
  CheckoutStatusResponse,
  InitiateCheckoutInput,
  InitiateCheckoutResponse,
  ListPaymentsParams,
  PaymentMonthTotals,
  PaymentsPage,
  MpesaInput,
  PayCrossBorderCheckoutInput,
  PayCrossBorderCheckoutResponse,
  PaystackInput,
  PaystackInitResponse,
  PaymentStatusResponse,
  StkPushInput,
  StkPushResponse,
  RequestOptions,
} from '../types'

export class PayModule {
  constructor(private readonly client: APIClient) {}

  /**
   * Initiate an M-Pesa STK Push payment for an order.
   *
   * @deprecated Open a Mitumba Pay session for the order instead: `MitumbaPay.createCheckoutSession`
   * (`@mitumba/pay`) with `source: { type: 'order', id }`, then `openMitumbaPay` (`@mitumba/pay-react`).
   * The session offers every payment method of the buyer's market. This method keeps its current route and
   * response for compatibility.
   */
  async initiateStk(input: StkPushInput, options?: RequestOptions): Promise<StkPushResponse> {
    return this.client.post<StkPushResponse>('/pay/stk', input, options)
  }

  /**
   * Initiate M-Pesa STK Push (alias for initiateStk).
   *
   * @deprecated Open a Mitumba Pay session for the order instead: `MitumbaPay.createCheckoutSession`
   * (`@mitumba/pay`) with `source: { type: 'order', id }`, then `openMitumbaPay` (`@mitumba/pay-react`).
   * The session offers every payment method of the buyer's market. This method keeps its current route and
   * response for compatibility.
   */
  async initMpesa(input: MpesaInput, options?: RequestOptions): Promise<StkPushResponse> {
    return this.client.post<StkPushResponse>('/pay/stk', input, options)
  }

  /**
   * Initiate a Paystack payment — returns access_code for inline popup.
   *
   * @deprecated Open a Mitumba Pay session for the order instead: `MitumbaPay.createCheckoutSession`
   * (`@mitumba/pay`) with `source: { type: 'order', id }`, then `openMitumbaPay` (`@mitumba/pay-react`).
   * The session offers every payment method of the buyer's market. This method keeps its current route and
   * response for compatibility.
   */
  async initPaystack(input: PaystackInput, options?: RequestOptions): Promise<PaystackInitResponse> {
    return this.client.post<PaystackInitResponse>('/pay/paystack/init', input, options)
  }

  /**
   * Initiate a provider-neutral checkout for an order.
   *
   * The payment provider is selected by the API. Continue checkout using the
   * returned next action, then poll {@link getCheckoutStatus} for payment state.
   * Retrying after cancellation requires the same input and idempotency key.
   *
   * @param input - Order, idempotency key, and buyer-selected payment method.
   * @param options - Request options, including an optional abort signal.
   * @returns The initiated attempt and its required continuation action.
   * @throws {APIError} When the API rejects or cannot initiate the checkout.
   */
  async initiateCheckout(
    input: InitiateCheckoutInput,
    options?: RequestOptions,
  ): Promise<InitiateCheckoutResponse> {
    return this.client.post<InitiateCheckoutResponse>('/pay/checkout/initiate', input, options)
  }

  /**
   * Pay a cross-border checkout (`checkouts.createCrossBorder`): the buyer is charged in their own currency, by mobile money from a
   * number of their own market. Poll {@link getCheckoutStatus} with the checkout id: its `amount` is what the buyer pays.
   *
   * @throws {APIError} 404 when the checkout is not a cross-border one; 409 `order_not_payable` once the quote has run out; 422
   * `payment_method_unavailable` for a card or a wallet no enabled provider reaches; 503 `payment_initiation_paused`.
   */
  async payCrossBorderCheckout(input: PayCrossBorderCheckoutInput, options?: RequestOptions): Promise<PayCrossBorderCheckoutResponse> {
    return this.client.post<PayCrossBorderCheckoutResponse>('/pay/checkout/cross-border/pay', input, options)
  }

  /**
   * Poll for the current status of a payment by its order ID.
   *
   * @deprecated Use {@link getCheckoutStatus} for the typed checkout lifecycle.
   * This method retains its legacy route and response for compatibility.
   */
  async getStatus(orderId: string, options?: RequestOptions): Promise<PaymentStatusResponse> {
    return this.client.get<PaymentStatusResponse>(`/pay/status/${orderId}`, undefined, options)
  }

  /**
   * Get the buyer-visible checkout lifecycle for a retail or bale order.
   */
  async getCheckoutStatus(orderId: string, options?: RequestOptions): Promise<CheckoutStatusResponse> {
    return this.client.get<CheckoutStatusResponse>(`/pay/checkout-status/${orderId}`, undefined, options)
  }

  /**
   * The signed-in buyer's payments that moved money and their refunds, newest first, for one month (UTC; the current
   * month by default). Page with `next_cursor`. Each row is in its own currency and market; no provider is named.
   *
   * @throws {APIError} `400 invalid_input` for a bad month, limit or market; `400 invalid_cursor`.
   */
  async listPayments(params?: ListPaymentsParams, options?: RequestOptions): Promise<PaymentsPage> {
    const query: Record<string, string | number> = {}
    if (params?.month !== undefined) query.month = params.month
    if (params?.cursor !== undefined) query.cursor = params.cursor
    if (params?.limit !== undefined) query.limit = params.limit
    if (params?.market !== undefined) query.market = params.market
    return this.client.get<PaymentsPage>('/pay/payments', Object.keys(query).length > 0 ? query : undefined, options)
  }

  /**
   * A month's totals of the buyer's payments and refunds, one row per market and currency, and the months that have any.
   *
   * @throws {APIError} `400 invalid_input`.
   */
  async getMonthTotals(params?: { month?: string; market?: string }, options?: RequestOptions): Promise<PaymentMonthTotals> {
    const query: Record<string, string> = {}
    if (params?.month !== undefined) query.month = params.month
    if (params?.market !== undefined) query.market = params.market
    return this.client.get<PaymentMonthTotals>('/pay/payments/totals', Object.keys(query).length > 0 ? query : undefined, options)
  }
}
