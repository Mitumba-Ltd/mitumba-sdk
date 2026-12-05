/** Secrets that link a device to an operator account: show `qr`, or let the person type `fallback_code`. */
export interface OpsLinkSecrets {
  qr: string
  token: string
  fallback_code: string
  expires_at: string
}

/** A started link attempt, waiting for the emailed code. */
export interface OpsLinkStart {
  link_attempt_id: string
  code_expires_at: string
}

/** The state of a link attempt. */
export type OpsLinkWait =
  | { status: 'pending' | 'code_expired' | 'expired' | 'cancelled' }
  | { status: 'linked'; device: OpsDevice | null }

/** A device linked to an operator account. */
export interface OpsDevice {
  id: string
  name: string
  model: string | null
  os: 'android' | 'ios' | null
  app_version: string | null
  remember: boolean
  linked_at: string
  last_seen_at: string
}

/** The operator account a device is linked to. */
export interface OpsAccount {
  name: string
  email: string
  org_id: string
}

/** Tokens for a linked device. */
export interface OpsDeviceSession {
  access_token: string
  refresh_token: string
  expires_in: number
  refresh_expires_at: string
}

/** Result of linking a device. */
export interface OpsLinkedDevice extends OpsDeviceSession {
  device_id: string
  account: OpsAccount
}

/** Proof of a fresh passkey check, from `iam.stepUpPasskeyFinish`. */
export interface OpsProofInput {
  proof: string
}

/** The emailed code that unlocks the link secrets. */
export interface VerifyOpsLinkEmailInput {
  code: string
}

/** Linked devices, with the most an account may link. */
export interface OpsDeviceList {
  data: OpsDevice[]
  limit: number
}

/** Input to link a device. Send exactly one of `token` and `code`. */
export interface OpsLinkDeviceInput {
  token?: string
  code?: string
  /** SubjectPublicKeyInfo, base64, ECDSA P-256. */
  public_key: string
  /** Over `opsCompanionMessages.link(token or normalised code)`. */
  signature: string
  name: string
  model?: string
  os?: 'android' | 'ios'
  app_version?: string
  remember: boolean
  attestation?: { kind: 'play_integrity' | 'app_attest'; payload: string }
}

/** Input to ask for a refresh nonce. */
export interface OpsRefreshNonceInput {
  device_id: string
  refresh_token: string
}

/** A single-use nonce to sign for a refresh. */
export interface OpsRefreshNonce {
  nonce: string
  expires_in: number
}

/** Input to refresh a device session. `signature` is over `opsCompanionMessages.refresh(device_id, nonce)`. */
export interface OpsRefreshInput extends OpsRefreshNonceInput {
  nonce: string
  signature: string
}

/** The signed-in device and its account. */
export interface OpsMe {
  account: OpsAccount
  device: OpsDevice
}

/** Input to change this device's settings. */
export interface UpdateOpsDeviceInput {
  name?: string
  remember?: boolean
}
