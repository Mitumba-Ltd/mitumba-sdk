import type { BaleCart, BaleCartLine, BaleCartProblem, BaleCheckout, BaleCheckoutStatus, CreatedBaleCheckout, CreateBaleCheckoutInput, AddToBaleCartInput, BaleQuote, BaleQuoteFulfilment, BaleQuoteRequest, BaleQuoteRequestDetail, BaleQuoteForBuyer, BaleQuoteStatus, StoreBaleQuoteRequest, SendBaleQuoteInput, CreateBaleQuoteRequestInput, Bale, BaleDetail, BaleFeedItem, BaleLandedPrice, BaleVariant, WholesaleForYouBale, WholesaleFeedParams, RestockList, BaleDeliveryOption, BaleDeliveryQuoteInput, BaleDeliveryQuotes, AddDepotInput, WholesaleDepot, UpdateDepotInput, WeeklyHours, BaleOrder, BaleOrderDelivery, BaleOrderParcel, BaleParcelStep, CreateBaleOrderInput, CreatedBaleOrder, PlatformSettingGroup, SearchResponse, SearchWholesaleBlock, SearchWholesaleHit, SearchWholesaleStrip, WholesaleForYou, WholesalePlacements } from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

// A placed bale order always has a pay-by; a bale order has one only while it awaits payment.
export type CreatedOrderPayBy = Assert<Equal<CreatedBaleOrder['pay_by'], string>>
export type OrderPayBy = Assert<Equal<BaleOrder['pay_by'], string | null>>
export type OrderHoldEnded = Assert<Equal<BaleOrder['hold_ended'], boolean>>

// The bale placement switches have a group of their own on the console's settings page.
export type WholesaleGroup = Assert<'Wholesale' extends PlatformSettingGroup ? true : false>

// A category search's strip holds the same bale cards as a bulk search, and may be absent or null.
export type StripCards = Assert<Equal<SearchWholesaleStrip['bales'], SearchWholesaleHit[]>>
export type StripPlacement = Assert<Equal<SearchWholesaleStrip['placement'], 'search_category'>>
export type StripOnResponse = Assert<Equal<SearchResponse['wholesale_strip'], SearchWholesaleStrip | null | undefined>>
export type CategoryPlacement = Assert<Equal<WholesalePlacements['search_category'], boolean>>

// The Home strip: reasons are for the caller, bales are the search card shape, and the placement is a boolean.
export type ForYouBales = Assert<Equal<WholesaleForYou['bales'], WholesaleForYouBale[]>>
export type ForYouShow = Assert<Equal<WholesaleForYou['show'], boolean>>
export type ForYouReasons = Assert<Equal<WholesaleForYou['reasons'][number], 'business_buyer' | 'bale_orders' | 'seller' | 'similar_purchases' | 'follows_wholesaler'>>
export type NavEntryPlacement = Assert<Equal<WholesalePlacements['nav_entry'], boolean>>
export type HomeIntentPlacement = Assert<Equal<WholesalePlacements['home_intent'], boolean>>

// A depot's county is a region id or null; it may be left out when adding one.
export type DepotRegionRead = Assert<Equal<WholesaleDepot['region_id'], string | null>>
export type DepotRegionAdd = Assert<Equal<AddDepotInput['region_id'], string | null | undefined>>

// Delivery quote prices are { currency, minor_units }, not KES numbers.
export type BalePerBale = Assert<Equal<BaleDeliveryOption['per_bale'], { currency: string; minor_units: number }>>
export type BaleTotal = Assert<Equal<BaleDeliveryOption['total'], { currency: string; minor_units: number }>>
export type BaleEta = Assert<Equal<BaleDeliveryOption['eta_days'], { min_days: number; max_days: number } | undefined>>

// An answer with a reason has no options and no band; one without has a band.
export type NoOptionsReason = Assert<Equal<Extract<BaleDeliveryQuotes, { reason: string }>['options'], []>>
export type ReasonValues = Assert<Equal<NonNullable<BaleDeliveryQuotes['reason']>, 'not_served' | 'too_heavy'>>
export type QuotedBand = Assert<Equal<Exclude<BaleDeliveryQuotes, { reason: string }>['band'], 'freight_50' | 'freight_100' | 'freight_200'>>

// The destination is a saved address or a destination, never both and never neither.
export const quoteByAddress: BaleDeliveryQuoteInput = { bale_id: 'b', variant_id: 'v', qty: 1, address_id: 'a' }
export const quoteByPoint: BaleDeliveryQuoteInput = { bale_id: 'b', variant_id: 'v', qty: 1, destination: { type: 'point', latitude: 0, longitude: 0 } }
// @ts-expect-error both address_id and destination
export const quoteByBoth: BaleDeliveryQuoteInput = { bale_id: 'b', variant_id: 'v', qty: 1, address_id: 'a', destination: { type: 'address', address_id: 'a' } }
// @ts-expect-error neither address_id nor destination
export const quoteByNeither: BaleDeliveryQuoteInput = { bale_id: 'b', variant_id: 'v', qty: 1 }

// A bale order's delivery and parcel are null for pickup; the store-only fields are optional.
export type OrderFreight = Assert<Equal<BaleOrder['freight_minor'], number | null>>
export type OrderDelivery = Assert<Equal<BaleOrder['delivery'], BaleOrderDelivery | null>>
export type OrderParcel = Assert<Equal<BaleOrder['parcel'], BaleOrderParcel | null>>
export type OrderParcelStep = Assert<Equal<BaleOrder['parcel_step'], BaleParcelStep | null | undefined>>
export type OrderReimbursement = Assert<Equal<BaleOrder['freight_reimbursement_minor'], number | undefined>>
export type DeliveryTier = Assert<Equal<BaleOrderDelivery['tier'], 'counter' | 'api'>>
export type DeliveryHub = Assert<Equal<BaleOrderDelivery['hub'], { node_id: string; name: string; address: string } | null>>
export type DeliveryLine2 = Assert<Equal<BaleOrderDelivery['address']['line2'], string | null>>
export type ParcelWaybill = Assert<Equal<BaleOrderParcel['waybill_number'], string | null>>
export type ParcelSteps = Assert<Equal<BaleParcelStep, 'handover' | 'ready' | 'wait'>>
export type CreatedFreight = Assert<Equal<CreatedBaleOrder['freight_minor'], number | null>>
export type QuoteIdOptional = Assert<Equal<CreateBaleOrderInput['delivery_quote_id'], string | undefined>>
export type AddressIdOptional = Assert<Equal<CreateBaleOrderInput['address_id'], string | undefined>>

// The delivered price per kg is { per_kg_minor, freight_minor, currency, county_name } or null, on a card, a variant and a Home strip card.
export type LandedShape = Assert<Equal<BaleLandedPrice, { per_kg_minor: number; freight_minor: number; currency: string; county_name: string }>>
export type LandedOnBale = Assert<Equal<Bale['landed'], BaleLandedPrice | null>>
export type LandedOnVariant = Assert<Equal<BaleVariant['landed'], BaleLandedPrice | null>>
export type LandedOnDetail = Assert<Equal<BaleDetail['variants'][number]['landed'], BaleLandedPrice | null>>
export type LandedOnFeed = Assert<Equal<BaleFeedItem['landed'], BaleLandedPrice | null>>
export type LandedOnRestock = Assert<Equal<RestockList['data'][number]['landed'], BaleLandedPrice | null>>
export type LandedOnForYou = Assert<Equal<WholesaleForYou['bales'][number]['landed'], BaleLandedPrice | null>>
// A search's bale card (the bulk block and the category strip) carries the delivered price when the server sends it.
export type LandedOnSearchHit = Assert<Equal<SearchWholesaleHit['landed'], BaleLandedPrice | null | undefined>>
export type LandedOnSearchBlock = Assert<Equal<NonNullable<SearchWholesaleBlock['data'][number]['landed']>, BaleLandedPrice>>
export type LandedOnSearchStrip = Assert<Equal<NonNullable<SearchWholesaleStrip['bales'][number]['landed']>, BaleLandedPrice>>
export type FeedSortLanded = Assert<'landed' extends NonNullable<WholesaleFeedParams['sort']> ? true : false>

// Requests for quotes: an order may name the quote it is placed from; a store never sees the buyer's phone or address.
export type OrderQuoteId = Assert<Equal<CreateBaleOrderInput['quote_id'], string | undefined>>
export type DetailQuotes = Assert<Equal<BaleQuoteRequestDetail['quotes'], BaleQuoteForBuyer[]>>
export type ListQuoteCount = Assert<Equal<BaleQuoteRequest['quotes'], number | null>>
export type QuoteFulfilment = Assert<Equal<BaleQuote['fulfilment'], BaleQuoteFulfilment>>
export type QuoteStates = Assert<Equal<BaleQuoteStatus, 'live' | 'accepted' | 'replaced' | 'superseded' | 'expired'>>
export type StoreBuyer = Assert<Equal<keyof StoreBaleQuoteRequest['buyer'], 'display_name' | 'business_name' | 'county'>>
export type QuoteValidity = Assert<Equal<SendBaleQuoteInput['validity_hours'], number>>
export type RequestGrade = Assert<Equal<CreateBaleQuoteRequestInput['grade'], 'Cream' | 'A' | 'B' | 'C' | undefined>>

// A cart line is either buyable with no problem, or flagged; a quoted line carries its quote id.
export type CartLineProblem = Assert<Equal<BaleCartLine['problem'], BaleCartProblem | null>>
export type CartLineQuote = Assert<Equal<BaleCartLine['quote_id'], string | null>>
export type CartTotal = Assert<Equal<BaleCart['total_minor'], number>>

// Add a variant or a quote, never both.
export type AddVariant = Assert<{ bale_id: string; qty: number } extends AddToBaleCartInput ? true : false>
export type AddQuote = Assert<{ quote_id: string } extends AddToBaleCartInput ? true : false>
// @ts-expect-error a quote line takes no quantity of its own
export const addBoth: AddToBaleCartInput = { quote_id: 'q', qty: 2 }

// A checkout's total is money in minor units, its status is one of four, and an order of it knows its checkout.
export type CheckoutTotal = Assert<Equal<BaleCheckout['total'], { currency: string; minor_units: number }>>
export type CheckoutStatuses = Assert<Equal<BaleCheckoutStatus, 'awaiting_payment' | 'paid' | 'expired' | 'cancelled'>>
export type CreatedOrderIds = Assert<Equal<CreatedBaleCheckout['order_ids'], string[]>>
export type CheckoutLines = Assert<Equal<CreateBaleCheckoutInput['lines'][number]['fulfillment'], 'pickup' | 'courier'>>
export type OrderCheckoutId = Assert<Equal<BaleOrder['checkout_id'], string | null>>

// A depot's opening hours: a week with every day present (closed days null), and its one-line text.
export type DepotHoursWeek = Assert<Equal<WholesaleDepot['opening_hours'], WeeklyHours | null>>
export type DepotHoursText = Assert<Equal<WholesaleDepot['opening_hours_text'], string | null>>
export type DepotUpdateMayOmitCounty = Assert<Equal<UpdateDepotInput, { region_id?: string | null; opening_hours?: Partial<WeeklyHours> | null }>>
