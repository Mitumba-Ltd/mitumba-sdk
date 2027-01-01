import type { MarketRefusal } from './markets'

import type { IdentityCheck } from './identity'
import type { WholesaleApplicationStatus } from './wholesale'

export type OnboardingKind = 'retail' | 'wholesale'

export type OnboardingKindState = 'none' | OnboardingKind

export type ChecklistItemId = 'phone' | 'payout' | 'identity' | 'first_listing' | 'business'

/** `waiting` means submitted and being checked. */
export type ChecklistItemStatus = 'done' | 'todo' | 'waiting'

/** A shop's setup progress, read by a member of its team. See `OnboardingModule.getStoreChecklist`. */
export interface StoreChecklist {
  store_id: string
  kind: 'retail' | 'wholesale'
  /** The owner's checklist. A step behind a permission the caller's role lacks is left out. */
  checklist: ChecklistItem[]
}

/** One order whose payout is still pending. See `OnboardingModule.getHeldOrders`. */
export interface HeldOrder {
  /** The order (retail) or bale order (wholesale). */
  order_id: string
  kind: 'retail' | 'wholesale'
  title: string
  photo_url: string | null
  /** First name only. */
  buyer_first_name: string | null
  /** ISO 8601; null when no delivery is recorded. */
  delivered_at: string | null
  /** Minor units, as `OnboardingState.payout_waiting.amount_minor`. */
  amount_minor: number
  currency: 'KES'
}

/** A page of a shop's held orders. */
export interface HeldOrdersPage {
  store_id: string
  kind: 'retail' | 'wholesale'
  orders: HeldOrder[]
  /** Pass back as `cursor` for the next page; null on the last page. */
  next_cursor: string | null
}

export interface HeldOrdersParams {
  /** 1 to 50, default 20. */
  limit?: number
  cursor?: string
}

export interface ChecklistItem {
  id: ChecklistItemId
  status: ChecklistItemStatus
  /** `business` is the only optional item. */
  required: boolean
}

export interface OnboardingDraft {
  kind: OnboardingKind
  step: string
  data: Record<string, unknown>
  updated_at: string
}

export type WholesaleSectionId = 'business' | 'identity' | 'store' | 'depot' | 'proof' | 'agreement'

export interface WholesaleSectionState {
  done: boolean
  missing: string[]
}

/** The parts of a wholesale application a reviewer can leave a note on. */
export type WholesaleReviewPart = 'business' | 'store' | 'depot' | 'proof' | 'agreement'

/** A reviewer's note on one part. `saved_again` turns true when the seller saves that part, or changes its photos, after the refusal. */
export interface WholesalePartNote {
  note: string
  saved_again: boolean
}

export interface WholesaleApplication {
  store_id: string | null
  review_status: WholesaleApplicationStatus
  /** The reviewer's reason when rejected. */
  review_note: string | null
  /**
   * One note per part the reviewer flagged, each with whether the seller has saved that part again since. Null
   * when the reviewer left no part notes (then `review_note` is the whole reason). Absent from older responses.
   */
  review_part_notes?: Partial<Record<WholesaleReviewPart, WholesalePartNote>> | null
  submitted_at: string | null
  /** The saved business section, or null before one is saved. */
  business: {
    type: 'individual' | 'registered'
    name: string
    kra_pin: string | null
    registration_number: string | null
    owner_role: string | null
    /** The owner's legal name, not the business's. Null for a business saved before it was asked for. */
    owner_legal_name: string | null
  } | null
  /** The saved store section, or null before one is saved. */
  store: {
    name: string
    tagline: string | null
    description: string | null
    origins: string[]
    logo_url: string | null
  } | null
  /** The saved depots, in the order they were added. Empty before one is saved. */
  depots: Array<{
    id: string
    name: string
    region_id: string | null
    area: string | null
    address: string | null
  }>
  /** The private documents uploaded with `purpose: 'wholesale_verification'` so far. */
  proof_document_ids: string[]
  sections: Record<WholesaleSectionId, WholesaleSectionState>
}

export type NameCheckStatus = 'none' | 'matched' | 'mismatch' | 'no_source'

export type NameCheckSource = 'airtel_kyc' | 'safaricom_b2c' | 'safaricom_lookup'

/** Tier 1: whether the payout number's registered name matches the legal name. The registered name is never returned. */
export interface NameCheck {
  /** `none` means not tried yet. `no_source` means no lookup could answer. */
  status: NameCheckStatus
  source: NameCheckSource | null
  /** Set while a Safaricom seller may still receive one small first payout, whose result returns the name. */
  first_payout_cap_minor: number | null
  /** The currency of the cap: the seller's market's; null when the seller has no known market. */
  currency: string | null
  /** True after a mismatch or when no source answered: the seller uploads an ID photo and an operator decides. */
  manual_review_needed: boolean
}

export type PayoutNameCheckStatus =
  | 'matched'
  | 'mismatch'
  | 'waiting_first_payout'
  | 'no_source'
  | 'no_destination'
  | 'no_legal_name'

export interface PayoutNameCheckResult {
  /** `matched` means tier 1 was reached. `mismatch` and `no_source` need a manual review. */
  status: PayoutNameCheckStatus
  identity_tier: 0 | 1 | 2
}

export interface OnboardingState {
  kind: OnboardingKindState
  draft: OnboardingDraft | null
  /** Empty when `kind` is `none`. */
  checklist: ChecklistItem[]
  identity: {
    tier: 0 | 1 | 2
    required_tier: 0 | 1 | 2
    latest: IdentityCheck | null
    name_check: NameCheck
  }
  /** Money due to the seller that is held until a missing step is done. */
  payout_waiting: { amount_minor: number; currency: 'KES' } | null
  /**
   * Where payouts go: the shop's default destination (or the one about to become it), as its team sees it, with a masked
   * label. Null before one is added. Absent only when the backend predates the field.
   */
  payout_destination?: OnboardingPayoutDestination | null
  /** Present when `kind` is `wholesale` or a wholesale draft exists. */
  wholesale?: WholesaleApplication | null
  /** Who the caller is. Absent only when the backend predates the field. */
  account?: OnboardingAccount
  /** The shop the caller owns, or null when they own none. Absent only when the backend predates the field. */
  shop?: OnboardingShop | null
}

export interface OnboardingPayoutDestination {
  /** The payout method, for example `mpesa_mobile`. */
  method: string
  /** What the method is called, for example `M-Pesa`. */
  method_name: string
  /** The masked label, for example `M-Pesa 0712 ••• 345`. The full number is never returned. */
  label: string
  /** `cooling_off`: added recently and not yet usable for a payout. */
  state: 'active' | 'cooling_off'
}

export interface OnboardingAccount {
  /** The caller's display name, or null when none is set. */
  display_name: string | null
  /** The county the caller sells from, as a display name (for example "Kisumu"), or null when unknown. */
  county: string | null
  /**
   * The legal name the caller gave as the owner (a wholesaler's own legal name, else the name on their first business):
   * the name payouts must be registered in. Null before one was given. Absent only when the backend predates the field.
   */
  legal_name?: string | null
}

export interface OnboardingShop {
  kind: OnboardingKind
  /** The shop's name. */
  name: string
  /** Active listings for a retail shop, active bales for a wholesale one. */
  listing_count: number
}

export interface SaveOnboardingDraftResult {
  updated_at: string
}

export interface SlugCheck {
  slug: string
  available: boolean
  /** Two alternatives when the slug is taken. */
  suggestions: string[]
}

/** Opening a shop or saving an application is refused with this body when the owner's market cannot be resolved. */
export type OnboardingMarketRefusal = MarketRefusal

export interface OpenRetailShopInput {
  legal_name: string
  /** The caller's verified phone number. */
  phone: string
  county: string
  shop: {
    name: string
    slug: string
    category: string
    tagline?: string | null
    logo_url?: string | null
    banner_url?: string | null
  }
  /** Version of each accepted agreement, e.g. `{ seller_terms: '2026-12' }`. */
  agreements: { seller_terms: string }
}

export interface OpenRetailShopOptions {
  /** Sent as the `Idempotency-Key` header. A retry with the same key returns the first result. */
  idempotencyKey: string
}

export interface OpenRetailShopResult {
  store: { id: string; slug: string }
  roles: string[]
  refresh_required: boolean
}

export interface WholesaleBusinessInput {
  type: 'individual' | 'registered'
  name: string
  /** Must match `^[AP]\d{9}[A-Z]$`. */
  kra_pin: string
  /** Required when `type` is `registered`. */
  registration_number?: string
  owner_role?: string
  /** The owner's legal name, not the business's. 2 to 120 characters. */
  owner_legal_name: string
}

export interface WholesaleApplicationStoreInput {
  name: string
  tagline?: string
  description?: string
  origins: string[]
  logo_url?: string
}

export interface WholesaleApplicationDepotInput {
  /** Set to update an existing depot. */
  id?: string
  name: string
  region_id: string
  area: string
  address: string
}

/** Any subset of the application. Sections that are left out are unchanged. */
export interface SaveWholesaleInput {
  business?: WholesaleBusinessInput
  store?: WholesaleApplicationStoreInput
  depots?: WholesaleApplicationDepotInput[]
  agreements?: { wholesale_terms: string }
}

/** The saved application. `refresh_required` is set on the call that created the wholesale role. */
export interface SaveWholesaleResult extends WholesaleApplication {
  refresh_required?: boolean
}
