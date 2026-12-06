import type { BaleOrder, CreatedBaleOrder, PlatformSettingGroup } from '../index'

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
