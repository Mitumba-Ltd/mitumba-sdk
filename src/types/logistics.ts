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
