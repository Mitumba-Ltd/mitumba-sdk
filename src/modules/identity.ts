import { APIClient } from '../client'
import type { IdentityCheck, StartIdentityCheckInput, StartedIdentityCheck, RequestOptions } from '../types'

export class IdentityModule {
  constructor(private readonly client: APIClient) {}

  /**
   * Start an identity check. The ID number is never returned. For tier 2 the answer carries
   * `capture` when a capture partner is available.
   *
   * Rejects with 409 `identity_in_use` or `attempts_exhausted`, and 400 `invalid_input`.
   */
  async start(input: StartIdentityCheckInput, options?: RequestOptions): Promise<StartedIdentityCheck> {
    return this.client.post<StartedIdentityCheck>('/listings/identity/checks', input, options)
  }

  /** The caller's latest identity check, or null when there is none. */
  async latest(options?: RequestOptions): Promise<IdentityCheck | null> {
    const result = await this.client.get<IdentityCheck | undefined>('/listings/identity/checks/latest', undefined, options)
    return result ?? null
  }

  /**
   * Send a private document (purpose `identity_document`, owned by the caller) for a person to
   * check by hand. The check moves to status `review`.
   */
  async submitManual(checkId: string, documentId: string, options?: RequestOptions): Promise<IdentityCheck> {
    return this.client.post<IdentityCheck>(
      `/listings/identity/checks/${encodeURIComponent(checkId)}/manual`,
      { document_id: documentId },
      options,
    )
  }
}
