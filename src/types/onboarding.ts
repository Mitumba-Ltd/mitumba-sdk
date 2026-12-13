import type { IdentityCheck } from './identity'
import type { WholesaleApplicationStatus } from './wholesale'

export type OnboardingKind = 'retail' | 'wholesale'

export type OnboardingKindState = 'none' | OnboardingKind

export type ChecklistItemId = 'phone' | 'payout' | 'identity' | 'first_listing' | 'business'

/** `waiting` means submitted and being checked. */
export type ChecklistItemStatus = 'done' | 'todo' | 'waiting'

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

export interface WholesaleApplication {
  store_id: string | null
  review_status: WholesaleApplicationStatus
  /** The reviewer's reason when rejected. */
  review_note: string | null
  submitted_at: string | null
  sections: Record<WholesaleSectionId, WholesaleSectionState>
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
  }
  /** Money due to the seller that is held until a missing step is done. */
  payout_waiting: { amount_minor: number; currency: 'KES' } | null
  /** Present when `kind` is `wholesale` or a wholesale draft exists. */
  wholesale?: WholesaleApplication | null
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
