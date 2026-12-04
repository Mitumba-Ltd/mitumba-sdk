import type { StorePermission, StoreRole } from './teams'
export type BaleGrade = 'Cream' | 'A' | 'B' | 'C'
export type BaleType = 'original' | 'sorted'

export interface WholesaleStore {
  id: string
  name: string
  slug: string
  tagline: string | null
  description: string | null
  logo_url: string | null
  origins: string[]
  verified: boolean
}

export interface WholesaleDepot {
  id: string
  name: string
  address: string | null
  city_id: string | null
  is_primary: boolean
}

export interface Bale {
  id: string
  store_id: string
  seller_id: string
  title: string
  category: string
  grade: BaleGrade
  bale_type: BaleType
  weight_kg: number
  origin: string | null
  est_pieces: number | null
  price_kes: number
  moq: number
  mix: string | null
  description: string | null
  city_id: string | null
  status: 'draft' | 'active' | 'sold_out'
  created_at: string
}

export interface BaleDetail extends Bale {
  images: string[]
  store: { name: string; slug: string; verified: boolean; sti: number | null }
}

export interface CreateBaleInput {
  title: string
  category: string
  grade: BaleGrade
  bale_type?: BaleType
  weight_kg: number
  origin?: string
  est_pieces?: number
  price_kes: number
  moq?: number
  mix?: string
  description?: string
  city_id?: string
  status?: 'draft' | 'active' | 'sold_out'
}

export interface WholesaleFeedParams {
  q?: string
  category?: string
  grade?: BaleGrade
  origin?: string
  city_id?: string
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
  is_primary?: boolean
}

// ── Bale Orders ──

export const BALE_ORDER_STATUSES = ['pending_payment', 'paid', 'confirmed', 'in_transit', 'delivered', 'completed', 'cancelled'] as const
export type BaleOrderStatus = typeof BALE_ORDER_STATUSES[number]

export type BaleFulfillment = 'pickup' | 'courier'

export interface BaleOrder {
  id: string
  bale_id: string
  buyer_id: string
  seller_id: string
  store_id: string
  title: string
  grade: string
  origin: string | null
  image_url: string | null
  qty: number
  unit_kes: number
  /** The bales' price: quantity x unit price, in whole KES. */
  total_kes: number
  /** The buyer protection fee (BPF) on the order, in whole KES; 0 when none is charged. */
  bpf_kes: number
  /** What the buyer pays: the bales' price plus the BPF, in whole KES. */
  amount_due_kes: number
  fulfillment: BaleFulfillment
  freight_kes: number | null
  status: BaleOrderStatus
  city_id: string | null
  buyer_name: string | null
  store_name: string | null
  created_at: string
  /**
   * What the store is paid, in whole KES, from the fees frozen with the order: the bales less the
   * commission and its VAT. Sent only to the store's team (`store:orders.read`), never to the buyer.
   */
  commission_kes?: number
  commission_vat_kes?: number
  receive_kes?: number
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
  amount_kes: number
  state: BalePayoutState
  created_at: string
  /** When the buyer's 48 hours end, after which an operator may release it. */
  releasable_from: string
  paid_at: string | null
}

export interface WholesaleEarnings {
  /** The newest 50. */
  data: BalePayout[]
  /** Whole KES. `waiting_kes` covers `buyer_window`, `awaiting_release` and `sending`. */
  totals: { waiting_kes: number; on_hold_kes: number; paid_kes: number; failed_kes: number }
}

/** A wholesale store the caller works in, with their role in it. */
export interface MyWholesaleStore {
  id: string
  name: string
  slug: string
  logo_url: string | null
  verified: boolean
  review_status: 'pending' | 'approved' | 'rejected'
  my_role: StoreRole
  my_permissions: StorePermission[]
  is_owner: boolean
}

export interface BaleOrderEvent {
  actor: string
  old_status: string | null
  new_status: string
  note: string | null
  created_at: string
}

export interface CreateBaleOrderInput {
  bale_id: string
  qty?: number
  fulfillment: BaleFulfillment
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
  total_kes: number
  bpf_kes: number
  amount_due_kes: number
}
