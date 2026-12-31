import { APIClient, STEP_UP_GRANT_HEADER, StepUpCancelledError, stepUpRequirementOf } from '../client'
import type { RequestOptions } from '../types'
import type {
  StepUpGrant,
  StepUpHandler,
  StepUpMethods,
  StepUpRequirement,
  StepUpStartInput,
  StepUpStarted,
  StepUpVerifyInput,
} from '../types/step-up'

export { STEP_UP_GRANT_HEADER, StepUpCancelledError, stepUpRequirementOf }

/** Whether the person closed the sheet without confirming. */
export function isStepUpCancelled(error: unknown): error is StepUpCancelledError {
  return error instanceof StepUpCancelledError
}

/**
 * Step-up ceremonies and the handler that shows them.
 *
 * Install the handler once (`sdk.stepUp.setHandler(...)` or `config.stepUp`). After that every call that is refused with
 * `403 step_up_required` opens the app's sheet, gets a grant and is retried once with it: the page and the form stay where they are.
 * A `session` grant is kept in memory for its life and reused by later session-tier requests; `fresh` and `critical` grants
 * are for the one request they were earned for.
 */
export class StepUpModule {
  constructor(private readonly client: APIClient) {}

  /** Installs, or with null removes, the app's sheet. */
  setHandler(handler: StepUpHandler | null): void {
    this.client.setStepUpHandler(handler)
  }

  /** Forgets every grant kept in memory (sign-out, account switch). The client does this on `setSession` too. */
  clear(): void {
    this.client.clearStepUpGrants()
  }

  /** Which methods this account can use for an action, strongest first. */
  methods(actionId: string, options?: RequestOptions): Promise<StepUpMethods> {
    return this.client.get<StepUpMethods>('/auth/step-up/methods', { action_id: actionId }, options)
  }

  /** Opens a challenge. For `passkey` it carries the WebAuthn options, for `sms` it sends the code. */
  start(input: StepUpStartInput, options?: RequestOptions): Promise<StepUpStarted> {
    return this.client.post<StepUpStarted>('/auth/step-up/start', input, options)
  }

  /** Answers a challenge and returns the grant. Rejects `401 invalid_code | passkey_unverified` (with `attempts_left`), `400 expired`, `429 step_up_locked` (with `retry_after`). */
  verify(input: StepUpVerifyInput, options?: RequestOptions): Promise<StepUpGrant> {
    return this.client.post<StepUpGrant>('/auth/step-up/verify', input, options)
  }

  /**
   * Opens the sheet now, for a change that is not itself a request (turning on the app lock). Only for `session` actions such as
   * `biometric_unlock.enable`. Resolves with the grant, which is kept in memory for the session requests that follow; rejects with
   * `StepUpCancelledError` when the person closes the sheet.
   */
  confirm(actionId: string, options?: RequestOptions): Promise<StepUpGrant> {
    return this.client.confirmStepUp(actionId, options?.signal)
  }

  /** Ends this session's grants on the server. */
  async revoke(options?: RequestOptions): Promise<void> {
    await this.client.post('/auth/step-up/revoke', undefined, options)
    this.clear()
  }

  /** The requirement in an error, for apps that show their own prompt. */
  requirementOf(error: unknown): StepUpRequirement | null {
    return stepUpRequirementOf(error)
  }
}
