/** A place where a buyer can collect an order, from `logistics.listPickupPoints`. */
export interface PickupPoint {
  /** `<partner>:<node_id>`, stable. */
  id: string
  /** The partner's id. */
  partner: string
  partner_name: string
  /** What checkout takes as the destination point. */
  node_id: string
  method: 'pickup_point' | 'branch_collection'
  name: string
  address: string
  latitude: number
  longitude: number
  /** As the partner gives it, for example `Mon-Sat 08:00-18:00`. */
  opening_hours: string | null
  /** Distance from `lat` and `lng` in kilometres (one decimal); null when no area was sent. */
  distance_km: number | null
}

export interface ListPickupPointsParams {
  /** Market code, two letters. */
  market: string
  /** A city id of that market. */
  city: string
  /** The buyer's area, sent together with `lng`. Only sorts the list and fills `distance_km`; never stored. */
  lat?: number
  lng?: number
  /** 1 to 50, default 20. */
  limit?: number
}

export interface PickupPointsResponse {
  data: PickupPoint[]
  /** How many points the city has, before `limit`. */
  total: number
  market: string
  city_id: string
}

// ── Delivery quotes of shop baskets ──

/** An amount in a currency's minor units. */
export interface LogisticsMoney {
  currency: string
  minor_units: number
}

export type BasketQuoteDestination =
  | { type: 'address'; address_id: string }
  | { type: 'point'; latitude: number; longitude: number; region?: string }

export interface QuoteBasketsInput {
  /** The market the parcel is delivered in: the buyer's. */
  market_code: string
  destination: BasketQuoteDestination
  /** One basket per shop, 1 to 20; each with 1 to 50 lines. */
  baskets: Array<{ store_id: string; items: Array<{ listing_id: string; variant_id?: string; quantity: number }> }>
  /** The shops are in other markets than `market_code`: each basket is priced on the lane from its shop's market, in the shop's currency. */
  cross_border?: true
}

export type BasketUnavailableReason = 'listing_unavailable' | 'outside_market' | 'no_carrier_for_lane'

export interface BasketQuoteHub {
  node_id: string
  name: string
  address: string
  latitude: number
  longitude: number
  opening_hours?: string
}

export interface BasketQuoteOption {
  /** Pass to checkout as the basket's delivery choice before `expires_at`. */
  quote_id: string
  method: string
  carrier: string
  carrier_name: string
  /** In the shop's currency (the checkout's). */
  price: LogisticsMoney
  expires_at: string
  eta?: { min_days: number; max_days: number }
  /** The collection point, for a pickup method. */
  hub?: BasketQuoteHub
}

export interface BasketQuoteResult {
  store_id: string
  status: 'available' | 'unavailable'
  reason?: BasketUnavailableReason
  options: BasketQuoteOption[]
}

export interface QuoteBasketsResponse {
  version: 1
  market_code: string
  cross_border?: true
  /** In request order. */
  baskets: BasketQuoteResult[]
}
