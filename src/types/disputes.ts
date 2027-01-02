export const DISPUTE_REASONS = ['not_received', 'not_as_described', 'damaged', 'counterfeit', 'wrong_item'] as const
export type DisputeReason = typeof DISPUTE_REASONS[number]

export const DESIRED_RESOLUTIONS = ['refund', 'replacement', 'partial_refund'] as const
export type DesiredResolution = typeof DESIRED_RESOLUTIONS[number]

export const DISPUTE_STATUSES = ['open', 'seller_responded', 'under_review', 'resolved_refund', 'resolved_release', 'resolved_partial', 'withdrawn'] as const
export type DisputeStatus = typeof DISPUTE_STATUSES[number]

export interface DisputeEvidence {
  id: string
  uploader_role: 'buyer' | 'seller' | 'admin'
  type: 'image' | 'text'
  /** Text, an image URL, or a private document id (`doc_…`, see `isDocumentId`) read with `documents.get`. */
  content: string
  created_at: string
}

/** The closed list of actions a case event carries. An action outside it reads `other`. */
export const DISPUTE_EVENT_ACTIONS = ['opened', 'evidence_added', 'seller_responded', 'escalated', 'offer_declined', 'offer_revised', 'resolved', 'withdrawn', 'other'] as const
export type DisputeEventAction = typeof DISPUTE_EVENT_ACTIONS[number]

export interface DisputeEvent {
  /** The event's public id. Absent from a server that predates the versioned case history. */
  id?: string
  /** The event's place in the case, from 1, in the order they happened. Absent from an older server. */
  ordinal?: number
  actor_role: 'buyer' | 'seller' | 'admin' | 'system'
  action: DisputeEventAction
  old_status: string | null
  new_status: string | null
  note: string | null
  created_at: string
}

/** What the shop can offer with its contest: a full refund, or part of the amount back. */
export const DISPUTE_OFFER_KINDS = ['refund', 'partial_refund'] as const
export type DisputeOfferKind = typeof DISPUTE_OFFER_KINDS[number]

/** Why the buyer declined the shop's offer. */
export const DISPUTE_OFFER_DECLINE_REASONS = ['amount_too_low', 'want_full_refund', 'want_replacement', 'other'] as const
export type DisputeOfferDeclineReason = typeof DISPUTE_OFFER_DECLINE_REASONS[number]

/** What the buyer sends when declining the shop's offer. Both parts are optional. */
export interface DeclineDisputeOfferInput {
  reason?: DisputeOfferDeclineReason
  /** 1 to 500 characters. */
  note?: string
}

/** The shop's one revised offer after the buyer declined: higher than the declined one. */
export interface ReviseDisputeOfferInput {
  kind: DisputeOfferKind
  /** Required for `partial_refund` (above the declined amount, below the disputed amount); absent for `refund`. */
  amount?: number
  note?: string
}

/** The shop's structured offer on a dispute, and the buyer's answer to it. */
export interface DisputeOffer {
  kind: DisputeOfferKind
  /** Whole units of the order's currency. The disputed amount for a full refund. */
  amount: number
  note: string | null
  offered_at: string
  /** `null` until the buyer answers. */
  response: 'accepted' | 'declined' | null
  responded_at: string | null
  /** `true` while the buyer may still accept or decline. */
  answerable: boolean
  /** Why the buyer declined, when they said. Absent from servers that predate declining with a reason. */
  decline_reason?: DisputeOfferDeclineReason | null
  decline_note?: string | null
  /** `true` once the shop revised its offer (it may do so once). */
  revised?: boolean
  /** `true` while the declined offer waits for the shop's one revision. */
  revisable?: boolean
}

/** The answer of every dispute mutation carries the canonical record after the write, so a client need not read again. */
export interface DisputeMutationAnswer {
  /** Absent from a server that predates canonical answers. */
  dispute?: Dispute
}

/** Every case of an order, newest first. */
export interface DisputeList {
  version: 1
  data: Dispute[]
}

/** The answer to `disputes.acceptOffer`, `disputes.declineOffer` and `disputes.reviseOffer`. */
export interface DisputeOfferAnswer extends DisputeMutationAnswer {
  ok: true
  status: DisputeStatus
  offer: DisputeOffer
}

export interface Dispute {
  /** The version of the case-history record. Absent from a server that predates it. */
  version?: 1
  id: string
  order_id: string
  buyer_id: string
  seller_id: string
  reason: DisputeReason
  description: string
  desired_resolution: DesiredResolution
  status: DisputeStatus
  amount_disputed: number
  /** The currency of `amount_disputed`, `resolution_amount` and the offer amount: the order's (whole units). */
  currency_code?: string | null
  resolution: 'refund' | 'release' | 'partial' | null
  resolution_amount: number | null
  resolution_note: string | null
  sti_impact: number | null
  seller_responded_at: string | null
  escalated_at: string | null
  resolved_at: string | null
  created_at: string
  updated_at: string
  /** The shop's offer, or `null` when it made none. */
  offer?: DisputeOffer | null
  evidence?: DisputeEvidence[]
  events?: DisputeEvent[]
}

export interface RaiseDisputeInput {
  reason: DisputeReason
  description: string
  desired_resolution: DesiredResolution
  evidence_urls?: string[]
  /** Private document ids (`documents.upload` with purpose `dispute_evidence` for this order). At most 6 items with `evidence_urls`. */
  evidence_documents?: string[]
}

export interface RespondDisputeInput {
  accept: boolean
  message?: string
  evidence_urls?: string[]
  /** Private document ids (`documents.upload` with purpose `dispute_evidence` for this order). At most 6 items with `evidence_urls`. */
  evidence_documents?: string[]
  /**
   * What the shop offers while contesting (`accept: false`), for the buyer to accept or decline.
   * `amount` is required for `partial_refund` (positive, below the disputed amount) and absent for `refund`.
   */
  offer?: { kind: DisputeOfferKind; amount?: number; note?: string }
}

export interface ResolveDisputeInput {
  resolution: 'refund' | 'release' | 'partial'
  amount?: number
  note?: string
}

export interface DisputeListParams {
  /** Defaults to `under_review` (the decision queue). `all` lists every status, newest first. */
  status?: DisputeStatus | 'all'
  /** Exact dispute, order, buyer or seller ID. */
  q?: string
  page?: number
}
