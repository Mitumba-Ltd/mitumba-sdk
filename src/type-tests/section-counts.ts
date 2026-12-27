import type { SectionCounts, SectionHolder, ShopKind } from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

export type CountsKind = Assert<Equal<SectionCounts['kind'], ShopKind>>
export type HolderKeys = Assert<Equal<keyof NonNullable<SectionCounts['orders']>['by_holder'], SectionHolder>>
export type OrdersMayBeNull = Assert<Equal<SectionCounts['orders'] extends null ? true : false, false>>
