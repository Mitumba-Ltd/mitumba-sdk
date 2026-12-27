// Phone pushes for the seller and buyer apps, and the app update policy (backend gaps G18 and G22).

export type PushApp = 'seller' | 'buyer'
export type PushPlatform = 'ios' | 'android'

export interface RegisterPushDeviceInput {
  app: PushApp
  /** A stable id the app keeps for this install (8 to 128 characters of `A-Za-z0-9._:-`). Not the push token, which rotates. */
  deviceId: string
  platform: PushPlatform
  /** `ExponentPushToken[...]`, from the expo-notifications wrapper. */
  expoPushToken: string
  /** The native token the wrapper reports: FCM on Android, APNs on iOS. Send both `nativePushToken` and its type, or neither. */
  nativePushToken?: string
  nativePushTokenType?: 'fcm' | 'apns'
  appVersion?: string
}

export interface RegisterPushDeviceResult {
  ok: true
  id: string
  /** True when this install already had other tokens, which are now replaced. */
  replaced: boolean
}

export interface UnregisterPushDeviceInput {
  app: PushApp
  deviceId: string
}

export interface ReplyToPushInput {
  /** `data.replyToken` from the push payload. Single use, 24 hours, and void after sign-out. */
  token: string
  /** 1 to 2000 characters. */
  body: string
}

/**
 * The notification category a message push names (`categoryId`). Register it in the app with a text-input
 * action, and send what the person types with `push.reply`.
 */
export const PUSH_REPLY_CATEGORY = 'message_reply'

export type AppUpdateStatus = 'ok' | 'update_available' | 'update_required'

export interface AppUpdatePolicyQuery {
  app: PushApp
  platform: PushPlatform
  /** The running app's version, e.g. `1.4.2`. Adds `status` to the answer. */
  version?: string
}

export interface AppUpdatePolicy {
  app: PushApp
  platform: PushPlatform
  /** The lowest version still supported: an older app must update before it is used. Null: no minimum. */
  minimum_version: string | null
  /** The newest version in the store: an older app may be offered it. Null: none announced. */
  latest_version: string | null
  /** The app's App Store or Google Play page. Set whenever a version is. */
  store_url: string | null
  /** A line for the update screen (up to 200 characters). */
  message: string | null
  /** Present when `version` was sent: `update_required` below the minimum, `update_available` below the latest, else `ok`. */
  status?: AppUpdateStatus
}
