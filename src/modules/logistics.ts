import { APIClient } from '../client'
import type { ListPickupPointsParams, PickupPointsResponse, RequestOptions } from '../types'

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
}
