import type { AddDepotInput, WholesaleDepot, BaleOrder, CreatedBaleOrder, PlatformSettingGroup, SearchResponse, SearchWholesaleHit, SearchWholesaleStrip, WholesaleForYou, WholesalePlacements } from '../index'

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
export type ForYouBales = Assert<Equal<WholesaleForYou['bales'], SearchWholesaleHit[]>>
export type ForYouShow = Assert<Equal<WholesaleForYou['show'], boolean>>
export type ForYouReasons = Assert<Equal<WholesaleForYou['reasons'][number], 'business_buyer' | 'bale_orders' | 'seller' | 'similar_purchases' | 'follows_wholesaler'>>
export type HomeIntentPlacement = Assert<Equal<WholesalePlacements['home_intent'], boolean>>

// A depot's county is a region id or null; it may be left out when adding one.
export type DepotRegionRead = Assert<Equal<WholesaleDepot['region_id'], string | null>>
export type DepotRegionAdd = Assert<Equal<AddDepotInput['region_id'], string | null | undefined>>
