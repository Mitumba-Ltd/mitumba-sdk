import type { MyShop, MyWholesaleStore, ShopKind, StoreMembershipFields } from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

// Each list names its kind, and the merged list holds either.
export type RetailKind = Assert<Equal<StoreMembershipFields['kind'], 'retail'>>
export type WholesaleKind = Assert<Equal<MyWholesaleStore['kind'], 'wholesale'>>
export type MergedKind = Assert<Equal<MyShop['kind'], ShopKind>>
export type ReviewOnlyForWholesale = Assert<Equal<MyShop['review_status'], 'pending' | 'approved' | 'rejected' | null>>
