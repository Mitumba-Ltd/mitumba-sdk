import { APIClient } from '../client'
import type {
  OpsDeviceList, OpsDeviceSession, OpsLinkDeviceInput, OpsLinkedDevice, OpsLinkSecrets, OpsLinkStart, OpsLinkWait, OpsMe,
  OpsProofInput, OpsRefreshInput, OpsRefreshNonce, OpsRefreshNonceInput, RequestOptions, UpdateOpsDeviceInput,
  VerifyOpsLinkEmailInput, OpsDevice,
} from '../types'

/**
 * The strings a linked device signs (ECDSA P-256, SHA-256) with its private key. The server checks
 * each signature against the public key the device sent when it linked.
 */
export const opsCompanionMessages = {
  link: (secret: string): string => `mitumba-ops-link.${secret}`,
  refresh: (deviceId: string, nonce: string): string => `mitumba-ops-refresh.${deviceId}.${nonce}`,
}

/** A typed link code as the server compares it: upper case, letters and digits only (`7kq4-m2xd` → `7KQ4M2XD`). */
export function normaliseOpsCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

const id = (value: string): string => encodeURIComponent(value)

/**
 * Linking a device to an operator account, and the device's own session.
 *
 * The operator side runs in a signed-in operator session: a passkey step-up
 * (`iam.stepUpPasskeyStart` / `stepUpPasskeyFinish`), then {@link startLink}, the emailed code, and a
 * single-use secret shown as a QR code or a typed code. The device side presents that secret with its
 * public key, then refreshes with signatures over server nonces.
 *
 * A device client keeps its own refresh token and device key: call {@link refreshNonce}, sign
 * `opsCompanionMessages.refresh(deviceId, nonce)`, then {@link refresh}, and use the returned access
 * token as the bearer token for {@link me}, {@link updateDevice} and {@link signOut}.
 */
export class OpsCompanionModule {
  constructor(private readonly client: APIClient) {}

  // ── Operator side ──

  /**
   * Start linking a device, with a step-up proof for `ops_link`. The operator is emailed a 6-digit code.
   *
   * @throws {APIError} `401 unauthorized`; `403 linking_unavailable`; `403 step_up_required`; `429 rate_limited`.
   */
  async startLink(input: OpsProofInput, options?: RequestOptions): Promise<OpsLinkStart> {
    return this.client.post<OpsLinkStart>('/auth/iam/ops-companion/link/start', input, options)
  }

  /**
   * Check the emailed code and get the link secrets.
   *
   * @throws {APIError} `400 code_invalid` (with `tries_left`); `404 not_found`; `410 code_expired`; `429 too_many_tries`.
   */
  async verifyLinkEmail(attemptId: string, input: VerifyOpsLinkEmailInput, options?: RequestOptions): Promise<OpsLinkSecrets> {
    return this.client.post<OpsLinkSecrets>(`/auth/iam/ops-companion/link/${id(attemptId)}/verify-email`, input, options)
  }

  /** New link secrets; the previous ones stop working. @throws {APIError} `404 not_found`. */
  async renewLink(attemptId: string, options?: RequestOptions): Promise<OpsLinkSecrets> {
    return this.client.post<OpsLinkSecrets>(`/auth/iam/ops-companion/link/${id(attemptId)}/renew`, undefined, options)
  }

  /** Wait (about 20 seconds per call) for the device. Call again while `pending`. @throws {APIError} `404 not_found`. */
  async waitForLink(attemptId: string, options?: RequestOptions): Promise<OpsLinkWait> {
    return this.client.get<OpsLinkWait>(`/auth/iam/ops-companion/link/${id(attemptId)}`, undefined, options)
  }

  /** Cancel a link attempt. */
  async cancelLink(attemptId: string, options?: RequestOptions): Promise<void> {
    await this.client.delete<void>(`/auth/iam/ops-companion/link/${id(attemptId)}`, undefined, options)
  }

  /** The signed-in operator's linked devices. */
  async listDevices(options?: RequestOptions): Promise<OpsDeviceList> {
    return this.client.get<OpsDeviceList>('/auth/iam/ops-companion/devices', undefined, options)
  }

  /**
   * Unlink a device, with a step-up proof for `ops_unlink`.
   *
   * @throws {APIError} `403 step_up_required`; `404 not_found`.
   */
  async unlinkDevice(deviceId: string, input: OpsProofInput, options?: RequestOptions): Promise<void> {
    await this.client.delete<void>(`/auth/iam/ops-companion/devices/${id(deviceId)}`, input, options)
  }

  // ── Device side ──

  /**
   * Link this device with the scanned token or the typed code (send it through {@link normaliseOpsCode}
   * before signing). No session is needed.
   *
   * @throws {APIError} `410 link_expired`; `400 invalid_signature`; `403 linking_unavailable`; `409 device_limit`; `429 rate_limited`.
   */
  async linkDevice(input: OpsLinkDeviceInput, options?: RequestOptions): Promise<OpsLinkedDevice> {
    return this.client.post<OpsLinkedDevice>('/auth/ops-companion/devices', input, options)
  }

  /** A single-use nonce to sign for the next refresh. @throws {APIError} `401 device_revoked`. */
  async refreshNonce(input: OpsRefreshNonceInput, options?: RequestOptions): Promise<OpsRefreshNonce> {
    return this.client.post<OpsRefreshNonce>('/auth/ops-companion/session/nonce', input, options)
  }

  /**
   * New tokens; the refresh token is rotated. Ask for a new nonce after any failure.
   *
   * @throws {APIError} `401 device_revoked`; `401 invalid_signature`.
   */
  async refresh(input: OpsRefreshInput, options?: RequestOptions): Promise<OpsDeviceSession> {
    return this.client.post<OpsDeviceSession>('/auth/ops-companion/session/refresh', input, options)
  }

  /** This device and its account. @throws {APIError} `401 device_revoked`. */
  async me(options?: RequestOptions): Promise<OpsMe> {
    return this.client.get<OpsMe>('/auth/ops-companion/me', undefined, options)
  }

  /** Rename this device or turn remembering on or off. @throws {APIError} `401 device_revoked`. */
  async updateDevice(input: UpdateOpsDeviceInput, options?: RequestOptions): Promise<{ device: OpsDevice }> {
    return this.client.patch<{ device: OpsDevice }>('/auth/ops-companion/devices/me', input, options)
  }

  /** Sign out of this device; it is unlinked. @throws {APIError} `401 device_revoked`. */
  async signOut(options?: RequestOptions): Promise<void> {
    await this.client.delete<void>('/auth/ops-companion/devices/me', undefined, options)
  }
}
