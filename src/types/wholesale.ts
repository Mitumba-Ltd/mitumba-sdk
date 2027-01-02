import type { ShopFigures, StorePermission, StoreRole } from './teams'
import type { AttributeInput, ListingDetail } from './listings'
import type { SearchWholesaleHit } from './search'
import type { CheckoutMoney } from './checkouts'
import type { BaleQuoteCounterStatus, BaleQuoteRequestEvent } from './quote-threads'

/** A grade as the first bales API wrote it. Grades are now attribute values (`grade:cream` ... `grade:mixed`). */
export type BaleGrade = 'Cream' | 'A' | 'B' | 'C'
/** A bale type as the first bales API wrote it. Bale types are now attribute values (`bale_type:original` ...). */
export type BaleType = 'original' | 'sorted'
export type BaleStatus = 'draft' | 'active' | 'sold_out'
export type BaleVariantStatus = 'on_sale' | 'not_offered'

/** One row of what a mixed bale holds. Shares add up to 100. */
export interface BaleContentsRow {
  label: string
  share: number
}

/** Where a wholesale application stands. */
export type WholesaleApplicationStatus = 'draft' | 'pending' | 'approved' | 'rejected'

export interface WholesaleStore {
  id: string
  name: string
  slug: string
  tagline: string | null
  description: string | null
  logo_url: string | null
  /** ISO 3166-1 alpha-2 codes ('GB', 'US'), upper case. Show `originName(code)`, never the code. Old free text is read as codes. */
  origins: string[]
  verified: boolean
  /** The market the store trades in (a code from `markets.list`). */
  market_code: string
  review_status: WholesaleApplicationStatus
  /** The reviewer's reason when `review_status` is `rejected`, otherwise null. */
  review_note: string | null
}

/** A day of the week in a depot's opening hours. */
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

/** One day's opening window: 24-hour `HH:MM` times, `close` after `open`. */
export interface DayHours {
  open: string
  close: string
}

/** A depot's opening hours for the week. A day is `null` when the depot is closed that day. */
export type WeeklyHours = Record<Weekday, DayHours | null>

export interface WholesaleDepot {
  id: string
  name: string
  address: string | null
  city_id: string | null
  /** The county the depot dispatches from (a region id from `markets.regions`), or null when not set. */
  region_id: string | null
  /** The depot's opening hours, every day present, or null when it has not said. */
  opening_hours: WeeklyHours | null
  /** The same hours on one line, e.g. `Mon-Sat 7:00-19:00`, or null when it has not said. */
  opening_hours_text: string | null
  is_primary: boolean
}

/**
 * The price per kg of a bale or variant delivered to the signed-in buyer's default address county:
 * (the variant's price + the cheapest freight of one bale to that county) / the variant's kg, to the
 * nearest whole unit of the buyer's currency. Shown as `≈ {currency} {per_kg_minor / 10 ** minor_unit}/kg delivered to {county_name}`.
 */
export interface BaleLandedPrice {
  /** The delivered price per kg, in whole KES. */
  per_kg_minor: number
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string
  /** The cheapest freight of one bale to the county, in whole KES. */
  freight_minor: number
  /** The county's name as shown: `Kisumu`. */
  county_name: string
}

export interface Bale {
  id: string
  store_id: string
  seller_id: string
  title: string
  description: string | null
  /** A leaf of the bale category tree (`wholesale.baleCategories`). */
  category_id: string
  /** The category's names from the root: `['Bales', 'Ladies', 'Tops & blouses']`. */
  category_path: string[]
  /** What a mixed bale holds; null when not given. */
  contents: BaleContentsRow[] | null
  flaws: string | null
  /** The photo slot (0 to 9) that shows the flaws. */
  flaw_photo_position: number | null
  /** What comes with it. */
  includes: string[] | null
  /** When the consignment arrived, YYYY-MM-DD. */
  arrived_on: string | null
  depot_id: string | null
  city_id: string | null
  /** The lowest price of a variant on sale, in whole KES. */
  price_minor: number | null
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string | null
  /** Bales on sale, across variants. */
  stock_quantity: number
  /** The lowest minimum order of a variant on sale. */
  moq: number
  /** Bales on sale less those held by unpaid orders and those bought. */
  available: number
  variant_count: number
  /** The cheapest variant's price per kg, in whole KES. */
  price_per_kg: number | null
  /**
   * The cheapest variant's delivered price per kg to the caller's default address county. Null when
   * signed out, with no default address or county, for a pickup-only bale, a lane with no carrier, or
   * when the estimate is unavailable: then show `price_per_kg` alone.
   */
  landed: BaleLandedPrice | null
  /** The bale's grade value, or the cheapest variant's: `grade:a`. */
  grade_value_id: string | null
  status: BaleStatus
  created_at: string
  updated_at: string
  /** @deprecated The category's name; use `category_id` and `category_path`. */
  category: string
  /** @deprecated Read `grade_value_id`. Null for Mixed grades. */
  grade: BaleGrade | null
  /** @deprecated Read the `bale_type` attribute. */
  bale_type: BaleType
  /** @deprecated The cheapest variant's weight; read each variant's `weight_kg`. */
  weight_kg: number | null
  /** @deprecated Read the `origin` attribute. */
  origin: string | null
  /**
   * How many pieces the bale holds, as a range over its variants on sale (the fewest lower estimate and the most upper one;
   * a variant with one estimate counts it at both ends): a card reads "180 to 220 pieces". Null when no variant gave an estimate.
   */
  pieces_min: number | null
  pieces_max: number | null
  /** @deprecated Read `pieces_min` and `pieces_max`, or each variant's `est_pieces_min` and `est_pieces_max`. */
  est_pieces: number | null
  /** @deprecated Always null; read `contents`. */
  mix: null
}

/** A bale as the store's own list shows it. See `WholesaleModule.myBales`. */
export interface MyBale extends Bale {
  /** The first photo, or null. */
  cover_image_url: string | null
  /** Paid orders for this bale, finished or open; unpaid and cancelled orders are not counted. */
  order_count: number
  /** Of those, the ones not yet completed. */
  open_order_count: number
  /** On sale, with at least 1 available and no more than `low_stock_threshold`. */
  low_stock: boolean
  /** The lightest variant on sale, in kg; null when no variant is on sale. Replaces the deprecated `weight_kg` on this list. */
  weight_kg_min: number | null
  /** The heaviest variant on sale, in kg. */
  weight_kg_max: number | null
  /** Times the bale's page was opened since views were recorded. */
  view_count: number
  /** And in the last 7 days. */
  views_7d: number
}

/** How `wholesale.myBales` orders the list. Ties keep the newest first. */
export type MyBalesSort = 'newest' | 'views' | 'orders' | 'stock' | 'price_asc' | 'price_desc'

export interface MyBalesResult {
  data: MyBale[]
  /** The most available units that still count as running low. */
  low_stock_threshold: number
}

/** A value of a bale option, with its sample photo. */
export interface BaleOptionValue {
  id: string
  label: string
  /** The attribute value it is (`grade:a`), for an attribute option. */
  value_id: string | null
  image_url: string | null
  /** What the grade means, for a grade value. */
  line: string | null
}

export interface BaleOption {
  id: string
  position: number
  label: string
  attribute_id: string | null
  size_system_id: string | null
  values: BaleOptionValue[]
}

export interface BaleVariant {
  id: string
  /** One value label per option, in option order. */
  values: string[]
  value_ids: string[]
  /** "Grade A · 45 kg". */
  label: string
  price: number
  stock_quantity: number
  /** Stock less bales held by unpaid orders and bales bought. */
  available?: number
  min_order: number
  /** The importer's lot or container reference. */
  sku: string | null
  weight_kg: number
  est_pieces_min: number | null
  est_pieces_max: number | null
  price_per_kg: number | null
  price_per_piece: number | null
  /** This variant's delivered price per kg to the caller's default address county; null as `Bale.landed`. */
  landed: BaleLandedPrice | null
  status: BaleVariantStatus
}

/** A row of a bale's details table; a grade row carries what the grade means. */
export interface BaleDetailRow extends ListingDetail {
  line: string | null
}

export interface BaleDetail extends Bale {
  options: BaleOption[]
  variants: BaleVariant[]
  details: BaleDetailRow[]
  /** The saved attribute values, in the shape the edit routes take. */
  attributes: Record<string, AttributeInput>
  images: string[]
  store: { name: string; slug: string; verified: boolean; sti: number | null } | null
}

/** A bale option as sent. An attribute value is matched from its label when `value_id` is omitted. */
export interface BaleOptionInput {
  label: string
  attribute_id?: string | null
  /** `bale-kg` for a weight option. */
  size_system_id?: string | null
  values: Array<{ label: string; value_id?: string | null }>
}

export interface BaleVariantInput {
  /** One value label per option, in option order. */
  values: string[]
  price: number
  stock_quantity: number
  min_order?: number
  sku?: string | null
  /** In kg; taken from a Weight option's value ("45 kg") when omitted. */
  weight_kg?: number
  est_pieces_min?: number | null
  est_pieces_max?: number | null
  status?: BaleVariantStatus
}

/** A bale's options and variants as a whole: up to 3 options, 30 values each, 100 variants. */
export interface SetBaleVariantsInput {
  options: BaleOptionInput[]
  variants: BaleVariantInput[]
}

export interface UpdateBaleVariantsInput {
  variants: Array<{
    id: string
    price?: number
    stock_quantity?: number
    min_order?: number
    sku?: string | null
    weight_kg?: number
    est_pieces_min?: number | null
    est_pieces_max?: number | null
    status?: BaleVariantStatus
  }>
}

/** A bale's own details. On an edit, only what is sent changes; `null` removes an attribute. */
export interface BaleDetailsInput {
  title?: string
  description?: string | null
  category_id?: string
  attributes?: Record<string, AttributeInput | null>
  contents?: BaleContentsRow[] | null
  flaws?: string | null
  flaw_photo_position?: number | null
  includes?: string[] | null
  /** YYYY-MM-DD. */
  arrived_on?: string | null
  /** One of the store's depots; a bale without a city takes the depot's. */
  depot_id?: string | null
  city_id?: string | null
  status?: BaleStatus
}

/** A new bale: its details, attributes, options and variants. A draft unless `status` says otherwise. */
export interface NewBaleInput extends BaleDetailsInput {
  title: string
  category_id: string
  options?: BaleOptionInput[]
  variants?: BaleVariantInput[]
}

/**
 * @deprecated The first bales API's shape: a bale with one variant, its grade and weight as options.
 * Published at once unless `status` says otherwise. Use `NewBaleInput`.
 */
export interface LegacyCreateBaleInput {
  title: string
  category: string
  grade: BaleGrade
  bale_type?: BaleType
  weight_kg: number
  origin?: string
  est_pieces?: number
  price_minor: number
  /** The currency of the amount; when sent it must be the shop's own (400 `currency_mismatch` otherwise). */
  currency?: string
  moq?: number
  mix?: string
  description?: string
  city_id?: string
  status?: BaleStatus
}

export type CreateBaleInput = NewBaleInput | LegacyCreateBaleInput

/** An edit. `price_minor` and `moq` set those of a bale with one variant. */
export interface UpdateBaleInput extends BaleDetailsInput {
  price_minor?: number
  /** The currency of the amount; when sent it must be the shop's own (400 `currency_mismatch` otherwise). */
  currency?: string
  moq?: number
}

/**
 * Feed filters. Attribute filters take values by slug, label or common spelling, several joined by
 * commas (`grade: 'a,b'`); `grade` also takes Cream, A, B and C.
 */
export interface WholesaleFeedParams {
  q?: string
  /** A node of the bale category tree, by id or slug: its whole branch. */
  category?: string
  grade?: string
  origin?: string
  bale_type?: string
  season?: string
  size_spread?: string
  labels?: string
  city_id?: string
  min_price?: number
  max_price?: number
  min_weight?: number
  max_weight?: number
  /** `landed`: the cheapest delivered price per kg first, among the newest 100 bales, where the caller's county is known; otherwise the newest first. */
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'landed'
  /** Up to 48. */
  limit?: number
  offset?: number
}

export interface BaleFeedItem extends Bale {
  image_url: string | null
  store: { name: string; slug: string; verified: boolean; sti: number | null }
}

export interface SaveWholesaleStoreInput {
  name: string
  tagline?: string
  description?: string
  logo_url?: string
  /** ISO 3166-1 alpha-2 codes from `ORIGIN_COUNTRIES`, at most `MAX_ORIGINS`. An unknown code answers 400 `invalid_origin`. */
  origins?: string[]
  /**
   * Up to 8. Each is a URL or a private document id (`documents.upload` with purpose
   * `wholesale_verification` for this store). Ids are accepted only once the store exists.
   */
  verification_photos?: string[]
}

export interface AddDepotInput {
  name: string
  address?: string
  city_id?: string
  /** A region id from `markets.regions('KE')` (one of the 47 counties). Omitted or null leaves it unset. */
  region_id?: string | null
  /** Opening hours. A day left out is closed; at least one day must be open. Omitted or null leaves them unset. */
  opening_hours?: Partial<WeeklyHours> | null
  is_primary?: boolean
}

/** What `wholesale.updateDepot` changes: its county, its opening hours, or both. A field left out stays as it is; `null` clears it. */
export interface UpdateDepotInput {
  region_id?: string | null
  opening_hours?: Partial<WeeklyHours> | null
}

/** What `wholesale.addDepot` and `wholesale.updateDepot` answer: the depot id, its county and its opening hours. */
export interface DepotRegion {
  id: string
  region_id: string | null
  opening_hours: WeeklyHours | null
  opening_hours_text: string | null
}

/** Where bales are delivered to: a saved address, or a point with an optional region. */
export type BaleDeliveryDestination =
  | { type: 'address'; address_id: string }
  | {
      type: 'point'
      latitude: number
      longitude: number
      /** A region name or id. Without one the point cannot be placed in the market. */
      region?: string
    }

/** The bale and quantity to price, and where it goes: `address_id` or `destination`, exactly one. */
export type BaleDeliveryQuoteInput = {
  bale_id: string
  variant_id: string
  /** Whole bales, 1 to 20. */
  qty: number
} & (
  | {
      /** One of the caller's saved addresses. */
      address_id: string
      destination?: never
    }
  | { destination: BaleDeliveryDestination; address_id?: never }
)

/** The weight band a bale ships in. */
export type BaleFreightBand = 'freight_50' | 'freight_100' | 'freight_200'

/** One way to deliver the bales, priced. Pick one by `quote_id` when ordering. */
export interface BaleDeliveryOption {
  quote_id: string
  /** Carrier id, e.g. `pickup_mtaani`. */
  carrier: string
  /** Carrier name to show the buyer. */
  carrier_name: string
  /** Fulfilment method, e.g. `doorstep`, `pickup_point`, `branch_collection`. New methods may appear. */
  method: string
  /** Delivery price of one bale. */
  per_bale: CheckoutMoney
  /** Delivery price of all `qty` bales. */
  total: CheckoutMoney
  /** Transit time in whole days; absent when the carrier gives none. */
  eta_days?: { min_days: number; max_days: number }
  /** ISO 8601 time after which the quote can no longer be used. */
  expires_at: string
  /** The collection point, for hub methods. */
  hub?: {
    node_id: string
    name: string
    address: string
    latitude: number
    longitude: number
    opening_hours?: string
  }
}

/** The bales can be delivered: one or more priced options. */
export interface BaleDeliveryQuoted {
  options: BaleDeliveryOption[]
  band: BaleFreightBand
  /** Number of bales priced. */
  pieces: number
  /** Weight of one bale, in kg. */
  weight_kg: number
  reason?: never
}

/** No delivery to offer. `not_served`: no carrier serves the lane. `too_heavy`: a bale is over the heaviest band. */
export interface BaleDeliveryUnavailable {
  options: []
  reason: 'not_served' | 'too_heavy'
  pieces: number
  weight_kg: number
  band?: never
}

/** The answer to `wholesale.quoteBaleDelivery`. Check `reason` to tell the two apart. */
export type BaleDeliveryQuotes = BaleDeliveryQuoted | BaleDeliveryUnavailable

// ── Bale Orders ──

export const BALE_ORDER_STATUSES = ['pending_payment', 'paid', 'confirmed', 'in_transit', 'delivered', 'completed', 'cancelled'] as const
export type BaleOrderStatus = typeof BALE_ORDER_STATUSES[number]

export type BaleFulfillment = 'pickup' | 'courier'

/** The frozen delivery of a courier bale order: the quote taken, and where it goes. */
export interface BaleOrderDelivery {
  quote_id: string
  /** Carrier id, e.g. `pickup_mtaani`. */
  carrier: string
  /** `counter`: the shop hands the parcel over at a counter and records the waybill. `api`: the carrier is booked by API. */
  tier: 'counter' | 'api'
  /** Fulfilment method, e.g. `doorstep`, `pickup_point`. New methods may appear. */
  method: string
  band: BaleFreightBand
  /** Freight of one bale, in whole KES. */
  per_bale_minor: number
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string
  /** Freight of the whole order, in whole KES. */
  freight_minor: number
  /** The collection point, for hub methods; null for a door method. */
  hub: { node_id: string; name: string; address: string } | null
  address: {
    name: string
    phone: string
    line1: string
    line2: string | null
    city: string
    county: string
    region_id: string | null
  }
}

/** The status of a bale order's parcel. New statuses may appear. */
export type BaleOrderParcelStatus = 'created' | 'awaiting_dropoff' | 'in_transit' | 'out_for_delivery' | 'action_required' | 'delivered' | 'returned' | 'cancelled' | 'lost'

/** The parcel a courier bale order ships under. */
export interface BaleOrderParcel {
  id: string
  status: BaleOrderParcelStatus
  carrier: string
  carrier_name: string
  /** The waybill the counter receipt records. */
  waybill_number: string | null
  tracking_number: string | null
  tracking_url: string | null
  tracking_website: string | null
}

/**
 * What the shop does next with a courier order's parcel (`BaleOrder.parcel_step`, store views only).
 * `handover`: a counter carrier, record the waybill and fare. `ready`: an API carrier, mark the
 * parcel ready. `wait`: the parcel is not open yet. The field is null when there is nothing to do.
 */
export type BaleParcelStep = 'handover' | 'ready' | 'wait'

export interface BaleOrder {
  id: string
  bale_id: string
  buyer_id: string
  seller_id: string
  store_id: string
  /** The variant bought; null for an order placed before variants. */
  variant_id: string | null
  /** What was bought, as it was then. */
  variant: BaleOrderVariant | null
  title: string
  /** @deprecated Read `variant`. */
  grade: BaleGrade | null
  /** @deprecated Read `variant`. */
  origin: string | null
  image_url: string | null
  qty: number
  unit_minor: number
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string
  /** The bales' price: quantity x unit price, in whole KES. */
  total_minor: number
  /** The buyer protection fee (BPF) on the order, in whole KES; 0 when none is charged. */
  bpf_minor: number
  /** What the buyer pays: the bales' price plus the BPF, in whole KES. */
  amount_due_minor: number
  fulfillment: BaleFulfillment
  /** KES of freight; null for pickup. */
  freight_minor: number | null
  /** The frozen delivery of a courier order; null for pickup. */
  delivery: BaleOrderDelivery | null
  /** The parcel a courier order ships under; null for pickup, and until it opens after payment. */
  parcel: BaleOrderParcel | null
  status: BaleOrderStatus
  /**
   * For an order awaiting payment, until when it can be paid: the end of its hold. After it the bales
   * are free for other buyers and a payment is refused; the buyer orders again. Null otherwise.
   */
  pay_by: string | null
  /** An order awaiting payment whose hold has ended: show it as expired. */
  hold_ended: boolean
  /** The checkout this order was placed in (`createBaleCheckout`); null for an order placed on its own. */
  checkout_id: string | null
  city_id: string | null
  buyer_name: string | null
  store_name: string | null
  created_at: string
  /** When the bales are collected from the depot (the buyer for pickup, the carrier for courier); null until the store sets it; absent from a worker older than the slots. */
  collection?: BaleOrderCollection | null
  /**
   * What the store is paid, in whole KES, from the fees frozen with the order: the bales less the
   * commission and its VAT. Sent only to the store's team (`store:orders.read`), never to the buyer.
   */
  commission_minor?: number
  commission_vat_minor?: number
  receive_minor?: number
  /** Freight the store is reimbursed, in whole KES. Store views only. */
  freight_reimbursement_minor?: number
  /** What the shop does next with the parcel; null when nothing. Store views only. */
  parcel_step?: BaleParcelStep | null
  /** Where the order's payout stands; `null` until one exists. Store views of one order only (`getBaleOrder`). */
  payout?: BaleOrderPayout | null
  /** The depot the bales leave from; `null` when the bale has none. Store views of one order only. */
  depot?: BaleOrderDepot | null
  /** What a parcel tag is printed from. Store views of one order only. */
  tags?: BaleOrderTags
}

/** A collection slot the store set on a bale order (`wholesale.setOrderCollection`). ISO 8601 date-times. */
export interface BaleOrderCollection {
  starts_at: string
  ends_at: string
  /** When the store last set it. */
  set_at: string
}

/** What `setOrderCollection` takes: ISO 8601 date-times with an offset. 15 minutes to 12 hours long, within 30 days. */
export interface BaleOrderCollectionInput {
  starts_at: string
  ends_at: string
}

/** The states of a bale payout, as `wholesale.earnings` gives them. */
export type BaleOrderPayoutState = 'buyer_window' | 'awaiting_release' | 'on_hold' | 'sending' | 'paid' | 'failed'

export interface BaleOrderPayout {
  state: BaleOrderPayoutState
  /** Whole KES. */
  amount_minor: number
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string
  /** When a waiting payout may be released (ISO): 48 hours after it was created. */
  releasable_from: string
  /** When it reached the store's destination; `null` until it has. */
  paid_at: string | null
}

export interface BaleOrderDepot {
  name: string
  address: string | null
  /** The county's name, when the depot has one. */
  county: string | null
}

/** The facts a tag is printed from: one tag per bale. */
export interface BaleOrderTags {
  /** The order's id, for the tag and the waybill. */
  order_ref: string
  /** How many tags to print: one per bale. */
  count: number
  bale_title: string
  variant_label: string | null
  weight_kg: number | null
  fulfillment: BaleFulfillment
  from: BaleOrderDepot | null
  /** Courier orders only. */
  to: { name: string | null; county: string | null; hub_name: string | null } | null
}

/**
 * The bale order actions. The store's team (`store:orders.fulfil`) confirms and dispatches; only the
 * buyer confirms receipt, which completes the order from `in_transit` (or `delivered`).
 * `deliver` is no longer accepted: the server answers 400 `invalid_action`.
 */
export type BaleOrderAction = 'confirm' | 'dispatch' | 'receive' | 'deliver'

/**
 * Where a bale payout stands: inside the 48 hours after the buyer confirmed receipt
 * (`buyer_window`), waiting for an operator to approve and release it (`awaiting_release`), held
 * while a problem is looked at (`on_hold`), sent and not yet confirmed (`sending`), `paid`, or
 * `failed` (it is sent again).
 */
export type BalePayoutState = 'buyer_window' | 'awaiting_release' | 'on_hold' | 'sending' | 'paid' | 'failed'

export interface BalePayout {
  id: string
  order_id: string
  title: string
  /** What the store is paid for the order, in whole KES: the bales less commission and its VAT. */
  amount_minor: number
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string
  state: BalePayoutState
  created_at: string
  /** When the buyer's 48 hours end, after which an operator may release it. */
  releasable_from: string
  paid_at: string | null
}

export interface WholesaleEarnings {
  /** The newest 50. */
  data: BalePayout[]
  /** Minor units of `currency`. `waiting_minor` covers `buyer_window`, `awaiting_release` and `sending`. */
  totals: { waiting_minor: number; on_hold_minor: number; paid_minor: number; failed_minor: number; currency: string }
}

/** A wholesale store the caller works in, with their role in it. */
export interface MyWholesaleStore {
  kind: 'wholesale'
  id: string
  name: string
  slug: string
  logo_url: string | null
  verified: boolean
  /** The market the store trades in (a code from `markets.list`). */
  market_code: string
  review_status: 'pending' | 'approved' | 'rejected'
  my_role: StoreRole
  my_permissions: StorePermission[]
  is_owner: boolean
  /** What waits in the store. */
  figures: ShopFigures
}

export interface BaleOrderEvent {
  actor: string
  old_status: string | null
  new_status: string
  note: string | null
  created_at: string
}

/** What a bale order froze of its variant. */
export interface BaleOrderVariant {
  label: string
  options: Array<{ label: string; value: string }>
  weight_kg: number | null
  est_pieces_min?: number | null
  est_pieces_max?: number | null
  sku?: string | null
  price?: number
}

export interface CreateBaleOrderInput {
  bale_id: string
  /** Needed when the bale has more than one variant on sale. */
  variant_id?: string
  /** The variant's minimum order when omitted. */
  qty?: number
  fulfillment: BaleFulfillment
  /** The quote_id of a wholesale.quoteBaleDelivery option. Required with ddress_id for 'courier'; not allowed for 'pickup'. */
  delivery_quote_id?: string
  /** The buyer's saved address to deliver to. Required for 'courier'; not allowed for 'pickup'. */
  address_id?: string
  /**
   * Order from a quote the caller received (see `wholesale.acceptQuote`). The order then takes the quote's
   * variant, quantity and unit price; `variant_id` and `qty`, when sent, must match the quote, and
   * `fulfillment` must be one the quote offers.
   */
  quote_id?: string
}

/** Which bale placements are on: each can be switched off by an operator. */
export interface WholesalePlacements {
  /** Show the "Buy in bulk" entry on Home. */
  home_entry: boolean
  /** Show the Bales menu entry and the bale cart icon. */
  nav_entry: boolean
  /** Bulk searches answer bales first. */
  search_bulk: boolean
  /** Category searches carry a strip of bales (`SearchResponse.wholesale_strip`). */
  search_category: boolean
  /** Home carries a "Restock by the bale" strip for a signed-in buyer (`GET /listings/wholesale/for-you`). */
  home_intent: boolean
  /** Shops see a Restock list. */
  seller_restock: boolean
}

/** Why the Home strip is shown to someone. For that person only. */
export type WholesaleForYouReason = 'business_buyer' | 'bale_orders' | 'seller' | 'similar_purchases' | 'follows_wholesaler'

/** A card on the Home strip: the search card with its delivered price per kg, ranked by it within its fit where it is known. */
export interface WholesaleForYouBale extends SearchWholesaleHit {
  landed: BaleLandedPrice | null
}

/** The Home strip of bales for the signed-in caller (`GET /listings/wholesale/for-you`). */
export interface WholesaleForYou {
  /** False when there is nothing to show: no signal, no live bale, or the placement is off. `reasons` and `bales` are then empty. */
  show: boolean
  /** Why it is shown, strongest first. */
  reasons: WholesaleForYouReason[]
  /** Up to 8 bale cards: a search's `wholesale.data` card with the delivered price per kg. */
  bales: WholesaleForYouBale[]
}

/** The light profile of someone who buys bales. It is not a seller account. */
export interface BusinessBuyerProfile {
  business_name: string
  county: string | null
  /** Where they sell: a market or their shop. */
  sells_at: string | null
  updated_at: string
}

export interface SaveBusinessBuyerInput {
  business_name: string
  county?: string | null
  sells_at?: string | null
}

/**
 * Bale orders of this much or more (whole KES) need a business buyer profile.
 *
 * @deprecated The threshold is per market and per currency. Read it from the `buyer_profile_required` refusal of
 * `wholesale.requestQuotes` and `wholesale.createBaleOrder`: `from` (whole units of `currency`), `from_minor` and `currency`. The value
 * is unchanged until this export is removed in the next major.
 */
export const BALE_BUYER_PROFILE_FROM_KES = 100_000

/** The bales offered to a shop to restock what it sells. */
export interface RestockList {
  /** False when the placement is off; the list is then empty. */
  enabled: boolean
  /** `what_you_sell` from the shop's live and sold pieces; `new_shop` when it has none: the newest bales. */
  reason: 'what_you_sell' | 'new_shop' | null
  /** The bale categories it restocks from, best first. */
  categories: Array<{ id: string; name: string }>
  /** Up to 24. */
  data: RestockBale[]
}

/** How the shop's own pieces in the matching category have sold. */
export interface RestockFit {
  /** The shop's category the tag is about. */
  category_id: string
  /** E.g. `Sneakers`. */
  category_name: string
  /** Pieces of it the shop has sold. */
  sold: number
  /** The middle number of days from listing to first sale (whole days, at least 1); null when none has a sale on record. */
  median_days: number | null
}

/** A bale offered to restock a shop. */
export interface RestockBale extends BaleFeedItem {
  /** Null when the shop has sold nothing in a category that restocks from this bale's category. */
  fit: RestockFit | null
  /** `Gikomba, Nairobi`: the bale's depot name and county, else the store's main depot. Null when unknown. */
  place: string | null
}

/** A photo of an option value's sample pieces. */
export interface BaleOptionValueImageResult {
  r2_key: string
  url: string
}

// ── Bale Images ──

/**
 * Result of uploading a bale image directly via multipart/form-data. Mirrors the listing image
 * upload result; the presign step reuses `PresignImageResponse` from the listings types.
 */
export interface BaleImageUploadResult {
  r2_key: string
  image_id: string
  url: string
}

// ── Wholesale Analytics ──

/**
 * Performance analytics for a wholesale store. Mirrors the retail `StoreAnalytics` shape where it
 * applies (revenue series, order breakdown) and adapts the rest to bales (top bales, bale totals).
 */
export interface WholesaleAnalytics {
  revenue: { date: string; revenue: number; orders: number }[]
  orders_breakdown: { date: string; completed: number; pending: number; cancelled: number }[]
  top_bales: { bale_id: string; title: string; orders: number; revenue: number }[]
  totals: { bales: number; orders: number; revenue: number }
}

/** The bale order just placed: its price, the BPF and what the buyer pays, in whole KES. */
export interface CreatedBaleOrder {
  id: string
  variant_id: string
  qty: number
  /** Pay before this, through Mitumba Pay (a session for the order): the end of its hold. */
  pay_by: string
  total_minor: number
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string
  bpf_minor: number
  amount_due_minor: number
  /** Freight within `amount_due_minor`; null for pickup. */
  freight_minor: number | null
}

// -- Requests for quotes --

/** Where a quote request is: `expired` once its 7 days pass, whether or not anything has written it. */
export type BaleQuoteRequestStatus = 'open' | 'accepted' | 'cancelled' | 'expired'

/** `bale`: asked on one bale (goes to its wholesaler). `category`: asked for bales of a category (up to 5 wholesalers). */
export type BaleQuoteRequestKind = 'bale' | 'category'

/** Where a quote is: `expired` once past `valid_until` or when its request has ended. */
export type BaleQuoteStatus = 'live' | 'accepted' | 'replaced' | 'superseded' | 'expired'

/** What the wholesaler offers to do with the bales. */
export type BaleQuoteFulfilment = 'pickup' | 'courier' | 'both'

/** A wholesaler's answer to one request, as the store sees it. */
export type BaleQuoteTargetStatus = 'pending' | 'quoted' | 'declined' | 'closed'

/** A quote: a unit price per bale for one bale variant of the wholesaler's. */
export interface BaleQuote {
  id: string
  request_id: string
  store_id: string
  bale_id: string
  variant_id: string
  qty: number
  /** Whole KES per bale. May be above the bale's listed price. */
  unit_minor: number | null
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string | null
  /** `unit_minor` times the quantity. */
  total_minor: number | null
  fulfilment: BaleQuoteFulfilment
  note: string | null
  /** ISO time. */
  valid_until: string
  status: BaleQuoteStatus
  created_at: string
}

/** A quote as the buyer reads it on their request. */
export interface BaleQuoteForBuyer extends BaleQuote {
  /**
   * `sti_score` is the store's Mitumba trust score (0 to 100; buyers do not review wholesalers), null when it has none;
   * `county` is where its primary depot ships from, null when no depot says.
   */
  store: { id: string; name: string; slug: string; verified: boolean; sti_score: number | null; county: string | null }
  bale_title: string
  /** A link into the existing conversation with the store, e.g. `/inbox?resolve=general&storeId=�`. */
  message_url: string
  /** The counter-offers with this wholesaler, oldest first. Absent from a server older than counter-offers. */
  counters?: BaleQuoteCounter[]
  /** Whether the buyer may still counter this quote: it is live and the buyer has not countered this wholesaler. */
  can_counter?: boolean
  /** Whether the buyer's counter waits for the wholesaler. */
  counter_to_answer?: boolean
}

/**
 * A counter-offer on a quote. One per side (buyer and wholesaler), per request and wholesaler, each open 24 hours. The
 * buyer counters below the quote; the wholesaler accepts, declines or answers once with a price between the two.
 */
export interface BaleQuoteCounter {
  id: string
  request_id: string
  store_id: string
  /** The quote it answers. */
  quote_id: string
  side: 'buyer' | 'store'
  /** Per bale, in the market's currency units (the unit of a listing's price). */
  unit_price: number
  /** unit_price times the quote's quantity. */
  total_price: number
  unit_minor: number
  currency: string
  note: string | null
  status: BaleQuoteCounterStatus
  expires_at: string
  created_at: string
  responded_at: string | null
  /** The live quote an accepted counter became. */
  result_quote_id: string | null
}

/** What a counter-offer takes: a price per bale in the market's currency units, and a line the other side reads. */
export interface BaleQuoteCounterInput {
  unit_price: number
  note?: string
}

/** An accepted counter-offer, and the live quote it became: order from it with `createBaleOrder({ quote_id })`. */
export interface AcceptedBaleQuoteCounter {
  counter: BaleQuoteCounter
  quote: { id: string; qty: number; unit_price: number; total_price: number; unit_minor: number; currency: string; valid_until: string }
}

/** A request for quotes. */
export interface BaleQuoteRequest {
  id: string
  kind: BaleQuoteRequestKind
  status: BaleQuoteRequestStatus
  /** The bale's title or the category's name. */
  subject: string
  bale_id: string | null
  variant_id: string | null
  category_id: string | null
  /** A grade value such as `grade:a`, when one was asked for. */
  grade_value_id: string | null
  qty_bales: number
  /** The kilograms the buyer asked for, when they asked in kg. */
  qty_kg: number | null
  destination_county: string
  /** YYYY-MM-DD. */
  needed_by: string
  note: string | null
  /** Whole KES: the estimate the business-profile rule was applied to. */
  est_value_minor: number | null
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string | null
  expires_at: string
  created_at: string
  accepted_quote_id: string | null
  /** How many wholesalers were asked (null where not counted). */
  targets: number | null
  /** How many quotes it has had, replaced ones aside (null where not counted). */
  quotes: number | null
  live_quotes: number | null
  /** The order placed from the accepted quote while it holds it, else null. */
  order_id: string | null
  /** How many wholesalers declined (null where not counted). */
  declined: number | null
  /** The cheapest quote still live. Filled on `myQuoteRequests`; null when none, and on the other answers. */
  cheapest_quote: BaleQuoteRequestCheapest | null
  /** The first photo of the bale asked about, else of the cheapest quote's bale. Filled on `myQuoteRequests`; null when none. */
  image_url: string | null
  /** How many of the wholesalers asked have opened the request: a count, never which. Filled on `myQuoteRequests` and `quoteRequest`. */
  seen_by?: number
  /** When anything last happened in the request's threads (a message or a line). Filled on `myQuoteRequests` and `quoteRequest`; null before any. */
  last_activity_at?: string | null
  /** The newest line in the request's threads, as a plain preview. */
  last_line?: string | null
  /** Messages and lines the buyer has not read across the request's threads. */
  unread_count?: number
}

/** The cheapest live quote on a request, as the list shows it. */
export interface BaleQuoteRequestCheapest {
  /** The quote's id. */
  id: string
  store_id: string
  store_name: string
  /** Whole KES per bale. */
  unit_minor: number | null
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string | null
  /** `unit_minor` times the quantity. */
  total_minor: number | null
  /** ISO time. */
  valid_until: string
}

/** A request with its quotes and the wholesalers it went to, for the buyer. */
export interface BaleQuoteRequestDetail extends Omit<BaleQuoteRequest, 'quotes'> {
  /** Cheapest first. Replaced quotes are left out. */
  quotes: BaleQuoteForBuyer[]
  wholesalers: Array<{
    store_id: string; name: string; status: BaleQuoteTargetStatus; decline_note: string | null; message_url: string
    /** The request's thread with this store (`wholesale.getRequestThread`); null for a request sent before threads. */
    thread_id: string | null
    last_activity_at: string | null
    last_line: string | null
    unread_count: number
  }>
  /** What happened on the request, oldest first: quotes sent, replaced, declined or expired, the request ending, the order placed. */
  events: BaleQuoteRequestEvent[]
}

/**
 * Ask for quotes. Name either a `bale_id` (its wholesaler is asked) or a `category_id` of the bale tree (up to 5
 * wholesalers stocking it are asked). Give `qty` in bales, or `kg` for a named bale (turned into bales by the
 * variant's weight, rounded up).
 */
export interface CreateBaleQuoteRequestInput {
  bale_id?: string
  variant_id?: string
  category_id?: string
  /** With a category only. */
  grade?: 'Cream' | 'A' | 'B' | 'C'
  qty?: number
  kg?: number
  /** A saved address of the caller: its county is the destination. */
  address_id: string
  /** YYYY-MM-DD, today to a year away. */
  needed_by: string
  note?: string
}

/** What an order from a quote takes: pass `quote_id`, `bale_id`, `variant_id` and `qty` to `createBaleOrder`. */
export interface BaleQuoteTerms {
  quote_id: string
  request_id: string
  bale_id: string
  variant_id: string
  qty: number
  unit_minor: number | null
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string | null
  total_minor: number | null
  fulfilment: BaleQuoteFulfilment
  valid_until: string
  /** Bales of the variant left now. */
  available: number
}

/** A request as the targeted store sees it: never the buyer's phone or address. */
export interface StoreBaleQuoteRequest extends Omit<BaleQuoteRequest, 'targets' | 'quotes' | 'live_quotes' | 'order_id'> {
  targets: null
  quotes: null
  live_quotes: null
  order_id: null
  buyer: { display_name: string; business_name: string | null; county: string }
  target_status: BaleQuoteTargetStatus
  decline_note: string | null
  /** How many other wholesalers the request went to (0 when it went to this store only). A count; they are never named. */
  others_asked: number
  /** The store's current quote on it (not replaced ones), or null. */
  my_quote: BaleQuote | null
  /** Whether the store can still quote or decline. */
  can_answer: boolean
  /** The store's thread with the buyer on this request; null for a request sent before threads. */
  thread_id: string | null
  last_activity_at: string | null
  /** The newest line in the thread, as a plain preview. */
  last_line: string | null
  /** Messages and lines the store has not read in the thread. */
  unread_count: number
  /** The counter-offers on this request with the store, oldest first. Absent from a server older than counter-offers. */
  counters?: BaleQuoteCounter[]
  /** Whether a buyer's counter-offer waits for the store. */
  counter_to_answer?: boolean
}

export interface StoreBaleQuoteRequestsParams {
  /** `open` (default): can still be answered. */
  status?: 'open' | 'quoted' | 'declined' | 'closed' | 'all'
  kind?: BaleQuoteRequestKind
  /** One request by id. */
  id?: string
  limit?: number
  offset?: number
}

/** A quote from the store, on one of its own live bale variants. */
export interface SendBaleQuoteInput {
  variant_id: string
  qty: number
  /** Whole KES per bale. */
  unit_minor: number
  /** The currency of the amount; when sent it must be the shop's own (400 `currency_mismatch` otherwise). */
  currency?: string
  fulfilment: BaleQuoteFulfilment
  /** 24 to 168 hours; it never lasts past the request. */
  validity_hours: number
  /** Needed to quote above the variant's listed price. */
  allow_above_listing?: boolean
  note?: string
}

// ── Bale cart and checkout ──

/** Why a line of the bale cart cannot be bought now; null when it can. */
export type BaleCartProblem =
  | 'bale_unavailable'
  | 'variant_unavailable'
  | 'own_bale'
  | 'below_minimum'
  | 'not_enough_stock'
  | 'quote_unusable'

/** One line of the bale cart: a bale variant and a quantity, read live. */
export interface BaleCartLine {
  id: string
  bale_id: string
  variant_id: string
  title: string
  /** The option values of the variant, e.g. `Cream · 45 kg`; empty for a bale with none. */
  variant_label: string
  image_url: string | null
  qty: number
  /** Whole KES per bale: the variant's price, or the quote's locked price for a quoted line. */
  unit_minor: number | null
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string | null
  /** Quantity x unit price, in whole KES. */
  line_minor: number | null
  /** The quote this line was added from, whose price and quantity are locked; null for an ordinary line. */
  quote_id: string | null
  weight_kg: number
  /** The least the variant sells in an order. */
  min_order: number
  /** What is left for this buyer: the variant's stock less bales bought and held by other buyers' orders. */
  available: number
  /** False when `problem` is set: the line is kept, flagged, and left out of the totals. */
  buyable: boolean
  problem: BaleCartProblem | null
}

/** The lines of one wholesaler. */
export interface BaleCartGroup {
  store_id: string
  store_name: string
  store_slug: string
  lines: BaleCartLine[]
  /** Whole KES of this group's buyable lines. */
  subtotal_minor: number
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string | null
}

/** The bale cart: separate from the retail cart, grouped by wholesaler in the order lines were added. */
export interface BaleCart {
  groups: BaleCartGroup[]
  line_count: number
  /** Whole KES of the buyable lines, before the buyer protection fee and freight. */
  total_minor: number
  /** ISO 4217 code of the `*_minor` amounts of this object. */
  currency: string | null
}

/** Add a bale variant (the bale's only on-sale variant when `variant_id` is left out), or a quote's line. */
export type AddToBaleCartInput =
  | { bale_id: string; variant_id?: string; /** Defaults to the variant's minimum order. */ qty?: number; quote_id?: undefined }
  | { quote_id: string; bale_id?: undefined; variant_id?: undefined; qty?: undefined }

export interface AddedBaleCartLine {
  id: string
  /** True when the variant (or quote) was already in the cart; nothing changed. */
  already_in_cart: boolean
  qty: number
  variant_id?: string
  quote_id?: string
}

/** How one picked cart line is delivered when it is checked out. */
export interface BaleCheckoutLineInput {
  cart_item_id: string
  fulfillment: BaleFulfillment
  /** A courier line names the delivery quote the buyer picked (`quoteBaleDelivery`) and a saved address. */
  delivery_quote_id?: string
  address_id?: string
}

/** Check out picked lines of the bale cart: one bale order per line, grouped under one checkout. */
export interface CreateBaleCheckoutInput {
  /** 8 to 128 characters. A repeated request with the same key and lines answers the same checkout. */
  idempotency_key: string
  /** 1 to 10 lines. */
  lines: BaleCheckoutLineInput[]
}

export interface BaleCheckoutMoney {
  currency: string
  minor_units: number
}

export type BaleCheckoutStatus = 'awaiting_payment' | 'paid' | 'expired' | 'cancelled'

/** One bale order of a checkout, with its share of the total. */
export interface BaleCheckoutOrder {
  order_id: string
  store_id: string
  store_name: string | null
  bale_id: string
  title: string
  variant_id: string | null
  qty: number
  fulfillment: BaleFulfillment
  status: BaleOrderStatus
  items_total: BaleCheckoutMoney
  delivery_fee: BaleCheckoutMoney
  /** The buyer protection fee, with its VAT when charged. */
  bpf: BaleCheckoutMoney
  /** What the buyer pays for this order: bales + delivery + buyer protection fee. */
  total: BaleCheckoutMoney
}

/** A checkout of bale orders, paid with one payment. */
export interface BaleCheckout {
  id: string
  invoice_number: string
  status: BaleCheckoutStatus
  market_code: string
  items_total: BaleCheckoutMoney
  delivery_total: BaleCheckoutMoney
  bpf_total: BaleCheckoutMoney
  /** What the buyer pays: the sum of the orders' totals. */
  total: BaleCheckoutMoney
  /** When the checkout stops being payable: the earliest hold among its orders. */
  due_at: string
  created_at: string
  orders: BaleCheckoutOrder[]
}

export interface CreatedBaleCheckout {
  checkout: BaleCheckout
  order_ids: string[]
}

// ── Saved bale alerts ──

/** The attributes a bale alert can look for, each by the values' slug, label or alias. */
export type BaleAlertAttributeKey = 'grade' | 'origin' | 'bale_type' | 'season' | 'size_spread' | 'labels'

/** What a bale alert looks for. Every field is optional but at least one must be given. A field left out is not looked at. */
export interface BaleAlertCriteria {
  /** A node of the bale category tree (`wholesale.baleCategories`); bales on it and below it match. */
  category_id?: string | null
  /** Words in the bale's title. */
  q?: string | null
  /** In minor units of the account's market currency. */
  min_price_minor?: number | null
  max_price_minor?: number | null
  min_weight_kg?: number | null
  max_weight_kg?: number | null
  city_id?: string | null
  /** Up to 10 values per attribute; a value nobody lists matches no bale. */
  attributes?: Partial<Record<BaleAlertAttributeKey, string[]>> | null
}

export interface BaleAlertInput extends BaleAlertCriteria {
  label?: string | null
  /** Default true. */
  enabled?: boolean
}

/** At least one field. */
export type BaleAlertUpdate = BaleAlertInput

export interface BaleAlert {
  id: string
  label: string | null
  enabled: boolean
  /** The caller's market when the alert was saved. */
  market_code: string
  category_id: string | null
  q: string | null
  min_price_minor: number | null
  max_price_minor: number | null
  currency_code: string
  min_weight_kg: number | null
  max_weight_kg: number | null
  city_id: string | null
  attributes: Partial<Record<BaleAlertAttributeKey, string[]>> | null
  /** When the caller last looked at the alert's new bales (`markBaleAlertsSeen`); a bale listed after it is new. */
  seen_at: string
  created_at: string
  updated_at: string
  /** Active bales that match and were listed since `seen_at`. 0 while the alert is off. */
  new_count: number
}

export interface BaleAlertList {
  data: BaleAlert[]
  /** The sum of `new_count`, for a badge. */
  total_new: number
  /** The most alerts one person may keep. */
  limit: number
}

export interface BaleAlertBalesParams {
  /** Only the bales listed since the alert was last seen. */
  new?: boolean
  limit?: number
  offset?: number
}

// ── A wholesaler's public page ──

export interface WholesalerDepot {
  id: string
  name: string
  address: string | null
  city_id: string | null
  region_id: string | null
  is_primary: boolean
  /** Weekly opening hours, and the same as one line of text, as on `WholesaleDepot`. */
  opening_hours: WeeklyHours | null
  opening_hours_text: string | null
  /** Active bales stored at this depot. */
  bale_count: number
}

/** One wholesaler in the list. */
export interface WholesalerListItem {
  id: string
  name: string
  slug: string
  tagline: string | null
  logo_url: string | null
  /** ISO 3166-1 alpha-2 codes the wholesaler sources from. */
  origins: string[]
  verified: boolean
  /** The wholesaler's trust score, or null. */
  sti: number | null
  market_code: string
  /** Active bales on sale. */
  bale_count: number
}

export interface WholesalerListParams {
  /** Only wholesalers of this market (a code from `markets.list`). */
  market?: string
  /** Part of the name, any case. */
  q?: string
  page?: number
  /** 1 to 50. Default 20. */
  page_size?: number
}

export interface WholesalerList {
  data: WholesalerListItem[]
  total: number
  page: number
  page_size: number
  has_more: boolean
}

export interface WholesalerPage {
  id: string
  name: string
  slug: string
  tagline: string | null
  description: string | null
  logo_url: string | null
  /** ISO 3166-1 alpha-2 codes the wholesaler sources from. */
  origins: string[]
  verified: boolean
  /** The wholesaler's trust score, or null. */
  sti: number | null
  market_code: string
  created_at: string
  /** The median minutes the wholesaler takes to answer a restock request (a quote or a decline), over its last 50 answered; null while it has answered none. */
  reply_time_minutes: number | null
  /** How many answered requests that median is taken from. */
  answered_requests: number
  /** Active bales in all. */
  bale_count: number
  depots: WholesalerDepot[]
  /** Its newest active bales (up to 24). */
  bales: BaleFeedItem[]
}
