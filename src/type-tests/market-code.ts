import type { MyShop, MyWholesaleStore, Store, StoreMembershipFields, UserProfile, WholesaleStore } from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

// The account's market is null until a phone is verified. A shop always has one.
export type ProfileMarket = Assert<Equal<UserProfile['market_code'], string | null>>
export type StoreMarket = Assert<Equal<Store['market_code'], string>>
export type MembershipRowMarket = Assert<Equal<(Store & StoreMembershipFields)['market_code'], string>>
export type MyShopMarket = Assert<Equal<MyShop['market_code'], string>>
export type MyWholesaleMarket = Assert<Equal<MyWholesaleStore['market_code'], string>>
export type WholesaleStoreMarket = Assert<Equal<WholesaleStore['market_code'], string>>
