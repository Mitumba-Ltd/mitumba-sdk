import type { ListingStatus } from './listings'

export interface CartItem {
  listing_id: string
  /** The line's variant. A listing in two colours is two lines. */
  variant_id?: string | null
  title: string
  /** The variant's price. */
  price: number
  condition: string
  size: string | null
  /** Units in the cart. */
  quantity: number
  /** The listing's status now. Only an `active` listing can be bought. */
  status: ListingStatus
  /** Units the listing has in total. */
  stock_quantity: number
  /** Units of the line's variant this buyer can have now: stock less units other buyers hold or bought. 0 when not active, or when the variant is not on sale. */
  available_quantity: number
  /** The fewest units of the variant that can be ordered. */
  min_order?: number
  /** `not_offered`: the seller stopped offering the variant; `gone`: the listing's options changed and it went. Neither can be bought. */
  variant_status?: 'on_sale' | 'not_offered' | 'gone'
  /** The line's options, e.g. `[{ label: 'Colour', value: 'Black' }]`; empty for a piece without options. */
  options?: Array<{ label: string; value: string }>
  /** The values joined, "Black / 42"; empty without options. */
  variant_label?: string
  /** The seller picks this value (seller's choice). */
  sellers_choice?: boolean
  store_id: string
  store_name: string
  store_slug: string
  /** Whether the line's shop takes orders now. False while it is away or paused; then nothing can be bought. */
  store_accepting_orders?: boolean
  /** When the shop takes orders again, while it is away or paused. */
  store_away_until?: string | null
  store_paused_until?: string | null
  /** The chosen colour's photo where it has one, otherwise the listing's cover. */
  image_url: string | null
  /**
   * @deprecated A flat legacy per-city fee, not a delivery price. Delivery is priced per shop at
   * checkout from the buyer's address (`POST /logistics/basket-quotes`).
   */
  delivery_fee: number
  /**
   * The market the checkout puts the line in (its city's market). One checkout is one market: check out each group with
   * `checkouts.create({ listing_ids })` of its lines. Null when the market cannot be found (checkout refuses it). Absent from
   * an older server.
   */
  market_code?: string | null
  /** The currency of `price`, from the market; null when the market is not known. */
  currency_code?: string | null
  /** Whether the line's market takes orders now. */
  market_orderable?: boolean
}

/**
 * Whether a cart line can be bought, as {@link cartLineAvailability} decides it.
 *
 * - `available`: every unit in the cart can be bought.
 * - `limited`: fewer units are left than the cart holds; `available_quantity` can still be bought.
 * - `reserved`: on sale, but every unit is held by other buyers' unpaid checkouts. It may come back.
 * - `sold`: sold out for good.
 * - `unavailable`: withdrawn by the seller (removed or back in draft).
 * - `shop_away`: on sale, but its shop is away or paused and takes no orders until it is back.
 */
/** A line to add with `cart.addLine`. */
export interface CartLineInput {
  /** The variant to buy. Needed when the listing has several (`400 variant_required`). */
  variant_id?: string
  /** Default: the variant's minimum order. */
  quantity?: number
}

/** A change to a cart line with `cart.changeLine`: its quantity, its options, or both. */
export interface CartLineChange {
  /** The line to change. Needed when the listing has several lines in the cart. */
  variant_id?: string
  quantity?: number
  /** Change the line's options in place. A line already holding that variant is joined into it. */
  new_variant_id?: string
}

export type CartLineAvailability = 'available' | 'limited' | 'reserved' | 'sold' | 'unavailable' | 'shop_away'
