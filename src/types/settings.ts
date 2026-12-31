/**
 * Fields a user may change on their own profile via `PUT /auth/me`. Every field is optional;
 * only the ones provided are updated. The server enforces the profile contract:
 *
 * - `display_name`: non-empty, at most 80 characters.
 * - `phone`: canonical Kenyan E.164, `+254` followed by 9 digits. Must be unique — a number
 *   already used by another account is rejected with `phone_taken` (409).
 * - `county`: one of Kenya's 47 canonical county names.
 * - `bio`: at most 500 characters.
 * - `avatar_url`: an absolute URL on a trusted Mitumba CDN origin (no arbitrary remote hosts).
 *
 * Invalid input is rejected with `invalid_input` (400). The updated `UserProfile` is returned.
 */
export interface UpdateProfileInput {
  display_name?: string
  phone?: string
  county?: string
  bio?: string
  avatar_url?: string
}

export interface ChangePasswordInput {
  current_password: string
  new_password: string
}

export interface Session {
  id: string
  device: string
  location: string
  last_active: string
  is_current: boolean
}

export interface NotificationPref {
  channel: string
  enabled: boolean
}

export interface Address {
  id: string
  label: string
  name: string
  phone: string
  line1: string
  line2: string | null
  city: string
  county: string
  is_default: boolean
  created_at: string
  /** The market the address is in (a market code from the registry), so a book can group by market. */
  market_code: string
}

export type AddAddressInput = Omit<Address, 'id' | 'is_default' | 'created_at' | 'market_code'>

export type PaymentMethodType = 'mpesa' | 'mpesa_till' | 'airtel' | 'telkom' | 'card' | 'mobile_money'

export interface PaymentMethod {
  id: string
  /** `mobile_money` is a wallet number saved on a network of the market's registry list (`network`). */
  type: PaymentMethodType
  label: string
  detail: string
  is_default: boolean
  created_at: string
  /** The registry network id (`Market.payments.networks`) the method is saved on, when it has one. */
  network?: string | null
  /** The market the method is saved in. */
  market_code?: string
  /** A wallet number in E.164, when the method is one. */
  phone?: string | null
}

/** A method of one of the fixed legacy types. */
export interface AddLegacyPaymentMethodInput {
  type: Exclude<PaymentMethodType, 'mobile_money'>
  label: string
  detail: string
}

/**
 * A method on a network the caller's market lists (`Market.payments.networks`). `detail` is a phone number of the market for a
 * `phone` network, or a 5 to 7 digit till number for a `till` one. Errors: 400 `unknown_network`, `invalid_phone`, `invalid_till`.
 * Saving the same number on the same network again answers the saved method's id.
 */
export interface AddNetworkPaymentMethodInput {
  network: string
  label: string
  detail: string
}

export type AddPaymentMethodInput = AddLegacyPaymentMethodInput | AddNetworkPaymentMethodInput

export type LinkedAccountProvider = 'google' | 'apple'

export interface LinkedAccount {
  provider: LinkedAccountProvider
  email: string | null
  connected_at: string
}
