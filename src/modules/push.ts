import { APIClient } from '../client'
import type { RegisterPushDeviceInput, RegisterPushDeviceResult, ReplyToPushInput, RequestOptions, UnregisterPushDeviceInput } from '../types'

/**
 * Phone pushes for the seller and buyer apps. What a person is sent, and when, follows their notification
 * settings and quiet hours (`notifications.getPreferences`, `updatePreferences`, `updatePreferenceSettings`).
 */
export class PushModule {
  constructor(private readonly client: APIClient) {}

  /**
   * Register this install for pushes: after sign-in once notifications are allowed, and again whenever the
   * Expo or native token changes (the new tokens replace the old ones for the same `deviceId`). One row per
   * person, app and install; a token another account held moves to this one.
   *
   * @throws {APIError} `400 invalid_input` for a malformed token or id.
   */
  async registerDevice(input: RegisterPushDeviceInput, options?: RequestOptions): Promise<RegisterPushDeviceResult> {
    return this.client.post<RegisterPushDeviceResult>('/notify/push/devices', {
      app: input.app,
      device_id: input.deviceId,
      platform: input.platform,
      expo_push_token: input.expoPushToken,
      ...(input.nativePushToken === undefined ? {} : { native_push_token: input.nativePushToken }),
      ...(input.nativePushTokenType === undefined ? {} : { native_push_token_type: input.nativePushTokenType }),
      ...(input.appVersion === undefined ? {} : { app_version: input.appVersion }),
    }, options)
  }

  /**
   * Stop pushes to this install: call it before signing out. Missing is not an error (`removed: false`). The
   * server also removes the phones of a session when it ends, and any phone Expo reports as no longer registered.
   */
  async unregisterDevice(input: UnregisterPushDeviceInput, options?: RequestOptions): Promise<{ ok: true; removed: boolean }> {
    return this.client.delete<{ ok: true; removed: boolean }>(`/notify/push/devices/${encodeURIComponent(input.deviceId)}?app=${encodeURIComponent(input.app)}`, undefined, options)
  }

  /**
   * Post the text typed into a message notification's Reply action, using the `replyToken` from the push payload.
   * Needs no sign-in, so it works from a locked phone; the token is single use and valid for 24 hours.
   *
   * @throws {APIError} `401 invalid_reply_token` or `reply_token_expired`; `409 reply_token_used`; `400`, `403` or `404`
   * `reply_refused` (blocked or closed thread: the token stays used); `503 reply_not_sent` (try again with the same token).
   */
  async reply(input: ReplyToPushInput, options?: RequestOptions): Promise<{ ok: true; message_id: string | null }> {
    return this.client.post<{ ok: true; message_id: string | null }>('/notify/push/reply', { token: input.token, body: input.body }, options)
  }
}
