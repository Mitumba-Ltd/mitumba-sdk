import { APIClient } from '../client'
import type { ListPickupPointsParams, PickupPointsResponse, QuoteBasketsInput, QuoteBasketsResponse, RequestOptions } from '../types'

export class LogisticsModule {
  constructor(private readonly client: APIClient) {}

  /**
   * The places in a city where a buyer can collect an order, with opening hours and, when an area is
   * sent, the distance. These are the points checkout offers for collection, so a point chosen here is
   * also an option at checkout. Sorted by distance when `lat` and `lng` are sent, otherwise by name.
   *
   * Public (no sign-in needed) and cacheable for five minutes. `lat` and `lng` only sort the list and
   * fill `distance_km`; they are not stored or passed to a partner.
   *
   * @throws {APIError} `404 market_not_found`, `404 city_not_in_market`, `400 invalid_input`.
   */
  async listPickupPoints(params: ListPickupPointsParams, options?: RequestOptions): Promise<PickupPointsResponse> {
    const query: Record<string, string | number> = { market: params.market.trim().toUpperCase(), city: params.city }
    if (params.lat !== undefined && params.lng !== undefined) {
      query.lat = params.lat
      query.lng = params.lng
    }
    if (params.limit !== undefined) query.limit = params.limit
    return this.client.get<PickupPointsResponse>('/logistics/pickup-points', query, options)
  }

  /**
   * Price delivery for each shop basket to the buyer's address or a point, before any order exists. Each available basket has options with a
   * `quote_id` that checkout takes before `expires_at`. With `cross_border: true` the shops are in other markets than `market_code` (the
   * buyer's): each is priced on its lane, in the shop's currency; a lane with no rate answers the basket `unavailable` with
   * `no_carrier_for_lane`. Signed in.
   *
   * @throws {APIError} `400 invalid_input`, `401 unauthorized`, `404 address_not_found`, `409 market_not_active`, `422 market_not_supported`.
   */
  async quoteBaskets(input: QuoteBasketsInput, options?: RequestOptions): Promise<QuoteBasketsResponse> {
    return this.client.post<QuoteBasketsResponse>('/logistics/basket-quotes', input, options)
  }
}
