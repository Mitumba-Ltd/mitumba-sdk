export type IdentityTier = 1 | 2

/**
 * A kind of identity document, by the id a market lists in `markets.get(...).identity_documents`. Open: a market may accept kinds that
 * are not named here, and the server checks the value against the market's own list.
 */
export type IdentityDocumentType = string

export type IdentityCheckStatus = 'pending' | 'passed' | 'failed' | 'review' | 'unavailable'

export type IdentityResultCode =
  | 'name_mismatch'
  | 'not_found'
  | 'dob_mismatch'
  | 'liveness_failed'
  | 'face_mismatch'
  | 'document_unsupported'

/** One identity check. The ID number is never returned, only its last three characters. */
export interface IdentityCheck {
  id: string
  tier: IdentityTier
  status: IdentityCheckStatus
  result_code: IdentityResultCode | null
  registered_name: string | null
  id_number_last3: string
  document_type: IdentityDocumentType
  attempts_left: number
  created_at: string
  decided_at: string | null
}

interface StartIdentityCheckBase {
  document_type: IdentityDocumentType
  id_number: string
  full_name: string
  /** `YYYY-MM-DD`. */
  date_of_birth: string
  consent_version: string
}

export interface StartTier1IdentityCheckInput extends StartIdentityCheckBase {
  tier: 1
  biometric_consent_version?: string
}

export interface StartTier2IdentityCheckInput extends StartIdentityCheckBase {
  tier: 2
  /** Required for tier 2. */
  biometric_consent_version: string
}

export type StartIdentityCheckInput = StartTier1IdentityCheckInput | StartTier2IdentityCheckInput

/** What a client needs to run the partner's capture step of a tier 2 check. */
export interface IdentityCapture {
  provider: 'smile_id'
  token: string
  partner_id: string
  job_id: string
}

/** The created check. `capture` is present for tier 2 when a capture partner is available. */
export interface StartedIdentityCheck extends IdentityCheck {
  capture?: IdentityCapture
}
