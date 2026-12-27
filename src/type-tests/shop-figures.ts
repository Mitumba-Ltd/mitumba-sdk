import type { MoneyComing, MyWholesaleStore, ShopFigures, StoreMembershipFields } from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

// Both shop lists carry the same figures, and each figure is null when the caller's role may not open it.
export type RetailFigures = Assert<Equal<StoreMembershipFields['figures'], ShopFigures>>
export type WholesaleFigures = Assert<Equal<MyWholesaleStore['figures'], ShopFigures>>
export type OrdersToHandle = Assert<Equal<ShopFigures['orders_to_handle'], number | null>>
export type MoneyByCurrency = Assert<Equal<ShopFigures['money_coming'], MoneyComing[] | null>>
export type Attention = Assert<Equal<ShopFigures['needs_attention'], boolean>>
