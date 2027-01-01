import { APIClient } from '../client'
import type { JoinMarketWaitlistAsAccountInput, JoinMarketWaitlistInput, MarketFeesResponse, MarketListingPricingResponse, MarketRegionsResponse, MarketsResponse, MarketWaitlistResult, RequestOptions } from '../types'

export class MarketsModule {
  constructor(private readonly client: APIClient) {}

  /**
   * List the platform's markets: the countries Mitumba operates in or plans to, with each
   * market's currency, locale, phone rules, region naming and payment rails.
   *
   * Public (no sign-in needed) and cacheable for a few minutes. Read this at runtime instead of
   * hardcoding a country, and pair it with the helpers exported from the package root
   * (`formatMoney`, `normalizePhone`, `findMarket`, ...).
   */
  async list(options?: RequestOptions): Promise<MarketsResponse> {
    return this.client.get<MarketsResponse>('/markets', undefined, options)
  }

  /**
   * The first-level regions of one market, e.g. Kenya's 47 counties, with the market's label for
   * them (`County` / `Counties`). Use this for every county or region picker, and send the
   * returned `name` back to the API: it is the canonical spelling the platform stores.
   *
   * `code` is an ISO 3166-1 alpha-2 market code (`"KE"`); it is uppercased before sending.
   * Public and cacheable. An unknown market rejects with a 404 rather than resolving empty.
   */
  async regions(code: string, options?: RequestOptions): Promise<MarketRegionsResponse> {
    const marketCode = encodeURIComponent(code.trim().toUpperCase())
    return this.client.get<MarketRegionsResponse>(`/markets/${marketCode}/regions`, undefined, options)
  }

  /**
   * What a seller is charged in one market: the retail and bale commission and VAT, as basis points
   * and minor units, so a terms screen can state the fee ("2.3% + KES 15 a sale") without a constant
   * of its own. Format the amounts with the market's currency.
   *
   * `code` is an ISO 3166-1 alpha-2 market code (`"KE"`); it is uppercased before sending. Public and
   * cacheable. A market without a fee configuration rejects with a 404.
   */
  async fees(code: string, options?: RequestOptions): Promise<MarketFeesResponse> {
    const marketCode = encodeURIComponent(code.trim().toUpperCase())
    return this.client.get<MarketFeesResponse>(`/markets/${marketCode}/fees`, undefined, options)
  }

  /**
   * How a listing is priced in one market: the lowest price a live piece may have (`min_price`) and the rounding steps
   * a bulk reprice may use, in whole units of `currency`. The listings API refuses a live price below `min_price`, so
   * a price field can say the floor before it is sent.
   *
   * `code` is an ISO 3166-1 alpha-2 market code; it is uppercased before sending. Public and cacheable. A market
   * without listing rules rejects with a 404.
   */
  async listingPricing(code: string, options?: RequestOptions): Promise<MarketListingPricingResponse> {
    const marketCode = encodeURIComponent(code.trim().toUpperCase())
    return this.client.get<MarketListingPricingResponse>(`/markets/${marketCode}/listing-pricing`, undefined, options)
  }

  /**
   * Ask to be told when Mitumba opens in a market that is not open yet ("Notify me"). Send an email address or a
   * phone number of that market, with the consent version of the text you showed.
   *
   * Public, no sign-in needed, and limited per client (429 `rate_limited`). Resolves `added` or `already_on_list`.
   * Rejects with 404 `market_not_found`, 409 `market_open`, 400 `invalid_phone` or `invalid_input`.
   */
  async joinWaitlist(input: JoinMarketWaitlistInput, options?: RequestOptions): Promise<MarketWaitlistResult> {
    return this.client.post<MarketWaitlistResult>('/listings/market-waitlist', input, options)
  }

  /**
   * The same for a signed-in account, using its own verified contact: the verified phone, else the verified
   * email, or the one named by `via`. Rejects with 409 `no_verified_contact` when it has none.
   *
   * Auth: signed in.
   */
  async joinWaitlistAsAccount(input: JoinMarketWaitlistAsAccountInput, options?: RequestOptions): Promise<MarketWaitlistResult> {
    return this.client.post<MarketWaitlistResult>('/listings/market-waitlist/me', input, options)
  }

  /**
   * Leave a list from the link in a message: `token` is the link's `t` value. Public. The contact is erased; the same
   * link twice is harmless. Rejects with 400 `invalid_token` for a link that is not genuine.
   */
  async leaveWaitlist(token: string, options?: RequestOptions): Promise<{ status: 'unsubscribed' }> {
    return this.client.post<{ status: 'unsubscribed' }>('/listings/market-waitlist/unsubscribe', { token }, options)
  }
}
