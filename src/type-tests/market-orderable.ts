import type { Listing, Store } from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

// A listing read says which market the piece is in and whether that market takes orders yet; a shop read says the latter.
export type ListingMarket = Assert<Equal<Listing['market_code'], string | null | undefined>>
export type ListingOrderable = Assert<Equal<Listing['market_orderable'], boolean | undefined>>
export type StoreOrderable = Assert<Equal<Store['market_orderable'], boolean | undefined>>
