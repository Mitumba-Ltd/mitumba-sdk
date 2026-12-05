import { APIClient } from '../client'
import type {
  AnswerApprovalInput, ApprovalAnswer, ApprovalStart, ApprovalWait, ApproverDevice, ApproverDeviceList, PendingApproval,
  RegisterApproverInput, RemoveApproverInput, RequestOptions,
} from '../types'

/**
 * The strings an approver device signs (ECDSA P-256, SHA-256) with its private key. The server checks
 * each signature against the public key the install registered.
 */
export const approverMessages = {
  register: (userId: string, installId: string): string => `mitumba-approver-register.${userId}.${installId}`,
  remove: (userId: string, installId: string): string => `mitumba-approver-remove.${userId}.${installId}`,
  answer: (approvalId: string, choice: string, nonce: string): string => `mitumba-approval.${approvalId}.${choice}.${nonce}`,
}

/**
 * App approval, the 2FA method `app`: a sign-in is approved by tapping, on a signed-in app install,
 * the number the signing-in screen shows.
 */
export class AppApprovalModule {
  constructor(private readonly client: APIClient) {}

  // ── On the signing-in screen ──

  /**
   * After the password, with the `temp_token` of a `requires_2fa` answer: start an approval and get
   * the number to show.
   *
   * @throws {APIError} `401 expired`; `400 not_configured`; `429 too_many_approvals`; `503 approval_unavailable` (offer another method).
   */
  async start(tempToken: string, options?: RequestOptions): Promise<ApprovalStart> {
    return this.client.post<ApprovalStart>('/auth/2fa/login/approval/start', { temp_token: tempToken }, options)
  }

  /**
   * Wait (about 20 seconds per call) for the answer. Call again while `pending`. On `approved` the
   * tokens are stored. `refused` ends this sign-in: start again from the password.
   *
   * @throws {APIError} `404 not_found`; `409 already_used`.
   */
  async wait(approvalId: string, tempToken: string, options?: RequestOptions): Promise<ApprovalWait> {
    const result = await this.client.get<ApprovalWait>(`/auth/2fa/login/approval/${encodeURIComponent(approvalId)}`, { temp_token: tempToken }, options)
    if (result.status === 'approved') await this.client.setSession(result)
    return result
  }

  // ── On an approver device ──

  /** @throws {APIError} `403 not_an_approver`. */
  async pending(installId: string, options?: RequestOptions): Promise<PendingApproval[]> {
    return (await this.client.get<{ data: PendingApproval[] }>('/auth/2fa/approvals/pending', { install_id: installId }, options)).data
  }

  /**
   * Answer with the number tapped, or `deny`, signed by the install's key.
   *
   * @throws {APIError} `403 not_an_approver`; `404 not_found`; `409 already_answered`; `410 expired`; `400 invalid_signature`.
   */
  async answer(approvalId: string, input: AnswerApprovalInput, options?: RequestOptions): Promise<ApprovalAnswer> {
    return this.client.post<ApprovalAnswer>(`/auth/2fa/approvals/${encodeURIComponent(approvalId)}/answer`, input, options)
  }

  // ── Approver devices ──

  async listDevices(options?: RequestOptions): Promise<ApproverDeviceList> {
    return this.client.get<ApproverDeviceList>('/auth/2fa/approvers', undefined, options)
  }

  /**
   * Register this install as an approver device. The first is primary. A known `install_id` replaces its key.
   *
   * @throws {APIError} `400 invalid_signature`; `409 too_many_approvers` (5).
   */
  async registerDevice(input: RegisterApproverInput, options?: RequestOptions): Promise<ApproverDevice> {
    return this.client.post<ApproverDevice>('/auth/2fa/approvers', input, options)
  }

  /** Remove a device from Security. @throws {APIError} `403 invalid_code`; `404 not_found`. */
  async removeDevice(id: string, input: RemoveApproverInput, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/auth/2fa/approvers/${encodeURIComponent(id)}`, input, options)
  }

  /** On signing out of the app: remove this install, signed over `approverMessages.remove`. */
  async removeThisDevice(input: { install_id: string; signature: string }, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>('/auth/2fa/approvers/self/remove', input, options)
  }

  /**
   * "Use your phone to approve sign-ins": turn 2FA on with app approval. `backup_codes` are new codes
   * to keep, or null when the account already has some.
   *
   * @throws {APIError} `400 no_approver`.
   */
  async enable(options?: RequestOptions): Promise<{ ok: true; backup_codes: string[] | null }> {
    return this.client.post<{ ok: true; backup_codes: string[] | null }>('/auth/2fa/app/enable', undefined, options)
  }
}
