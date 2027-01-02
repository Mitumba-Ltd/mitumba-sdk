# @mitumba/sdk — API Reference

Complete reference for every endpoint the SDK wraps. All paths are relative to the base URL.

**Base URL:** `https://api.mitumba.africa`

---

## Conventions

### Authentication

Protected endpoints require an `Authorization: Bearer <access_token>` header. The SDK injects this automatically when a token is configured.

### Response Shapes

**Paginated responses:**
```typescript
{
  data: T[]
  total: number
  page: number
  page_size: number
  has_more: boolean
}
```

**Error responses:**
```typescript
{
  error: string       // machine-readable code
  message?: string    // human-readable description
  details?: unknown   // Zod validation details (400 only)
}
```

---

## App label (`appId`)

`new MitumbaSDK({ baseUrl, appId: 'seller' })` sends `X-Mitumba-App: seller` on `auth.login()` and `auth.verify2FA()` so the session list shows which app a session belongs to. Lowercase letters, digits, `-` and `_`, 1 to 40 characters; another value is ignored. A label only, it grants nothing, and `RequestOptions.headers` cannot override it.

---

## Step-up (`sdk.stepUp`)

A change that needs the person to confirm again (where the shop is paid, the team, closing a shop, passkeys) is refused with `403 step_up_required` and a typed `requirement`. Install the app's sheet once and the SDK does the rest:

```ts
const sdk = new MitumbaSDK({ baseUrl, stepUp: async (requirement, helpers) => {
  const { methods } = await helpers.methods()          // the account's methods, strongest first
  const started = await helpers.start(methods[0])      // passkey: WebAuthn options; sms: sends the code
  // ... show your sheet, then:
  return helpers.verify({ challenge_id: started.challenge_id, code })   // the grant, or return null to cancel
} })
await sdk.stores.addPayoutDestination(shopId, input)   // opens the sheet, then retries once with the grant
```

- A request refused with `step_up_required` calls the handler and is retried **once** with the grant (`X-Step-Up-Grant`). A second refusal is the error. `RequestOptions.stepUp = false` returns the raw error.
- Cancelling rejects with `StepUpCancelledError` (`isStepUpCancelled`). Concurrent identical requests share one sheet.
- `requirement.tier`: `session` (any request, until the grant expires), `fresh` (the same request, a few times, 60 seconds), `critical` (the same request, once, 60 seconds).
- Grants are held in memory only. Never put one in a URL, a cookie or storage.
- `sdk.stepUp.confirm(actionId)` opens the sheet now for a session-tier change that is not itself a request (turning on the app lock) and keeps the grant in memory.
- `sdk.stepUp.methods(actionId)`, `.start({ action_id, request_hash, method })`, `.verify({ challenge_id, code | credential })`, `.revoke()`, `.clear()`, `stepUpRequirementOf(error)`.
- Errors from `verify`: `401 invalid_code | passkey_unverified` (with `attempts_left`), `400 expired`, `429 step_up_locked` (with `retry_after`).

### Calls that can ask for a step-up

Besides the shop and passkey actions, these account calls can answer `403 step_up_required` once the platform turns the requirement on. An app that installs a `stepUp` handler needs no other change. An app without one receives the refusal as an `APIError` with `code === 'step_up_required'` and the `requirement` in `body`. A person who closes the sheet gets `StepUpCancelledError`: treat it as "nothing happened", not as a failure.

| Call | Action id | Tier |
|---|---|---|
| `settings.changePassword` | `account.password.change` | fresh |
| `settings.setup2FA`, `settings.add2FAMethod`, `settings.startPasskeyRegistration` | `second_factor.add` | session |
| `settings.disable2FA`, `settings.delete2FA`, `settings.disable2FAMethod`, `settings.delete2FAMethod` | `second_factor.disable` | critical |
| `auth.regenerateBackupCodes` | `backup_codes.regenerate` | critical |
| `settings.unlinkAccount` | `linked.unlink` | fresh |
| `oauth.revokeConsent` | `consent.revoke` | fresh |
| `settings.requestDataExport` (a new request, not the answer to an existing one) | `privacy.export.request` | fresh |
| `auth.requestAccountDeletion` | `account.delete.request` | critical |
| `settings.updateProfile` with a phone that replaces another, `auth.confirmPhoneCode` that replaces another | `account.phone.change` | critical |
| `auth.changeEmail` | `account.email.change` | critical |
| `settings.revokeAllSessions` | `session.revoke_all` | session |

An account with no passkey, authenticator, usable phone or backup code is never asked: the sheet would have nothing to offer.

## Auth Module (`/auth`)

### `POST /auth/register` — Register a new account

**Auth:** Public

| Mode | Request Body | Response (Success) |
|---|---|---|
| Email + Password | `{ email, password (min 8), display_name?, device? }` | `201 { access_token, refresh_token, expires_in: 900 }` |
| Phone OTP | `{ phone }` _(format: `+254XXXXXXXXX`)_ | `200 { message: "OTP sent. Verify with POST /auth/otp/verify" }` |

**Errors:** `invalid_input` (400), `email_taken` (409), `otp_rate_limited` (429), `otp_send_failed` (502), `market_unresolved` (422, the phone's calling code belongs to no market: the server never assumes one)

---

### `POST /auth/login` — Log in to existing account

**Auth:** Public

| Mode | Request Body | Response (Success) |
|---|---|---|
| Email + Password | `{ email, password, device?, remember? }` | `200 { access_token, refresh_token, expires_in: 900 }` or `200 { requires_2fa: true, temp_token }` |
| Phone OTP | `{ phone }` | `200 { message: "OTP sent. Verify with POST /auth/otp/verify" }` |

> When `remember: true`, the refresh token TTL extends from 7 days to 180 days.

**Errors:** `invalid_input` (400), `invalid_credentials` (401), `account_suspended` (403)

---

### `POST /auth/otp/send` — Send OTP code

**Auth:** Public  
**Body:** `{ phone: string }`  
**Response:** `200 { message: "OTP sent." }`  
**Errors:** `sms_otp_disabled` (400), `invalid_input` (400), `otp_rate_limited` (429), `otp_send_failed` (502)

---

### `POST /auth/otp/verify` — Verify OTP code

**Auth:** Public  
**Body:** `{ phone, code }` _(code is 6 digits)_  
**Response:** `200 { access_token, refresh_token, expires_in: 900 }`  
**Errors:** `sms_otp_disabled` (400), `invalid_input` (400), `otp_expired` (400), `otp_max_attempts` (400), `otp_invalid` (400), `account_suspended` (403)

---

### `POST /auth/refresh` — Refresh token pair

**Auth:** Public  
**Body:** `{ refresh_token: string }`  
**Response:** `200 { access_token, refresh_token, expires_in: 900 }`  
**Errors:** `invalid_input` (400), `invalid_token` (401), `token_expired` (401)

---

### `POST /auth/logout` — Revoke refresh token

**Auth:** Protected  
**Body:** `{ refresh_token: string }`  
**Response:** `200 { ok: true }`

---

### `GET /auth/me` — Get current user profile

**Auth:** Protected

**Response:**
```typescript
{
  id: string
  email: string | null
  phone: string | null
  display_name: string | null
  city_id: string | null
  onboarding_completed: boolean
  email_verified: boolean
  phone_verified_at: string | null
  email_verified_at: string | null
  is_active: boolean
  created_at: string
  roles: string[]
}
```

---

### `PUT /auth/me` — Update profile

**Auth:** Protected  
**Body:** `{ display_name?, phone?, county?, bio?, avatar_url? }`  
**Response:** `200 { ok: true }`

---

### `POST /auth/forgot-password` — Request password reset email

**Auth:** Public  
**Body:** `{ email: string }`  
**Response:** `200 { message: "Reset link sent" }`

---

### `POST /auth/reset-password` — Reset password with token

**Auth:** Public  
**Body:** `{ token: string, password: string }`  
**Response:** `200 { message: "Password reset successfully" }`

---

### `POST /auth/change-password` — Change password

**Auth:** Protected  
**Body:** `{ current_password: string, new_password: string }`  
**Response:** `200 { ok: true }`

---

### `POST /auth/onboarding/complete` — Complete onboarding

**Auth:** Protected  
**Body:** `{ display_name: string, county: string, phone: string }`  
**Response:** `200 { ok: true }`

---

### `POST /auth/verify-email/send` — Send email verification code

**Auth:** Mixed (authenticated or pass `{ email }`)  
**Body:** `{ email? }` _(optional if authenticated)_  
**Response:** `200 { ok: true }`

---

### `POST /auth/verify-email/confirm` — Verify email with code

**Auth:** Mixed  
**Body:** `{ code: string, email?: string }`  
**Response:** `200 { ok: true }`

---

### Phone verification and step-up by SMS

```typescript
auth.sendPhoneCode(phone)                 // POST /auth/phone/verify/send
auth.confirmPhoneCode(phone, code)        // POST /auth/phone/verify/confirm
auth.sendStepUpSms()                      // POST /auth/step-up/sms/send
auth.verifyStepUpSms(code)                // POST /auth/step-up/sms/verify
```

**Auth:** Protected

| Route | Body | Answer |
|---|---|---|
| `POST /auth/phone/verify/send` | `{ phone }`, any accepted Kenyan format | `200 { masked: "0712 ••• 678", resend_after: 60 }`. `409 phone_in_use` when another account has the number verified. `429 rate_limited` with `retry_after` |
| `POST /auth/phone/verify/confirm` | `{ phone, code }` | `200 { phone: "+254712345678", phone_verified_at }`. Errors: `400 invalid_code` with `attempts_left`, `410 code_expired`, `429 too_many_attempts` |
| `POST /auth/step-up/sms/send` | none | `200 { masked, resend_after }`. `409 no_verified_phone`. `403 phone_recently_changed` within 7 days of a phone change |
| `POST /auth/step-up/sms/verify` | `{ code }` | `200 { access_token, refresh_token, expires_in }`. `verifyStepUpSms` stores the returned session the way `login` does. The session counts as a fresh second factor, like a 2FA step-up |

Codes have six digits and last 10 minutes, with 5 tries. A code can be resent after 60 seconds.

`GET /auth/me` returns `phone_verified_at: string | null` and `email_verified_at: string | null`. `GET /auth/capabilities` returns `phone_signup_enabled: boolean`. `POST /auth/onboarding/complete` answers `409 phone_unverified` when a verified phone is required and the `phone` sent is not the verified one.

### Passkeys and biometric unlock

`GET /auth/capabilities` returns `passkey_first_factor?: boolean`; draw the passkey button only when it is `true` and the device supports passkeys. The SDK moves the server's JSON; the ceremony (`navigator.credentials`, or the platform passkey module) is the app's.

| Method | Route | Notes |
|---|---|---|
| `auth.passkeys.registrationOptions()` | `POST /auth/passkeys/registration/options` | Needs a second factor used in the last 10 minutes, else 403 `step_up_required`. 409 `passkey_limit` at 10. |
| `auth.passkeys.register(registrationId, credential, name?)` | `POST /auth/passkeys/registration/verify` | Returns the `Passkey`. 400 `expired` or `invalid_passkey`, 409 `already_registered`. |
| `auth.passkeys.authenticationOptions()` | `POST /auth/passkeys/authentication/options` | Public. No account named: the device offers its passkeys. |
| `auth.passkeys.authenticate(attemptId, credential, { remember? })` | `POST /auth/passkeys/authentication/verify` | Stores the session, or returns `TwoFactorRequired` when the platform asks for a second factor after the passkey. 401 `passkey_not_recognised`, 403 `account_suspended`, 429. A passkey sign-in counts as a second factor. |
| `auth.passkeys.list()` / `rename(id, name)` / `remove(id)` | `GET`, `PATCH`, `DELETE /auth/passkeys[/:id]` | `remove` needs a second factor used in the last 10 minutes. |
| `auth.devices.list()` | `GET /auth/devices` | Devices with biometric unlock on. |
| `auth.devices.enableBiometricUnlock({ device_id, app, device_name? })` | `POST /auth/devices/biometric-unlock` | Needs a second factor used in the last 5 minutes. |
| `auth.devices.disableBiometricUnlock(app, deviceId)` | `DELETE /auth/devices/biometric-unlock/:app/:deviceId` | 404 when it was not on. |

Biometric unlock is a record, not a credential: it never counts as a second factor, and the server ends it on sign-out, remote sign-out, password change and phone change.


---

### `POST /auth/2fa/login` — Verify 2FA during login

**Auth:** Public  
**Body:** `{ temp_token: string, code: string }`  
**Response:** `200 { access_token, refresh_token, expires_in: 900 }`

---

### `POST /auth/2fa/setup` — Setup 2FA (get TOTP secret)

**Auth:** Protected  
**Response:** `200 { secret: string, otpauth_uri: string }`

---

### `POST /auth/2fa/verify` — Confirm 2FA setup

**Auth:** Protected  
**Body:** `{ code: string }`  
**Response:** `200 { ok: true, backup_codes: string[] }`

---

### `POST /auth/2fa/disable` — Disable 2FA

**Auth:** Protected  
**Body:** `{ code: string }`  
**Response:** `200 { ok: true }`

---

### `GET /auth/sessions` — List active sessions

**Auth:** Protected  
**Response:** `200 { data: Session[] }`

```typescript
interface Session {
  id: string
  device: string
  location: string
  last_active: string
  is_current: boolean
}
```

---

### `DELETE /auth/sessions/:id` — Revoke a session

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `GET /auth/notification-prefs` — Get notification preferences

**Auth:** Protected  
**Response:** `200 { data: Array<{ channel: string, enabled: boolean }> }`

---

### `PUT /auth/notification-prefs/:channel` — Update notification pref

**Auth:** Protected  
**Body:** `{ enabled: boolean }`  
**Response:** `200 { ok: true }`

---

### `GET /auth/preferences` — Get user preferences

**Auth:** Protected  
**Response:** `200 { data: Record<string, string> }`

---

### `PUT /auth/preferences` — Update user preferences

**Auth:** Protected  
**Body:** `{ prefs: Record<string, string> }`  
**Response:** `200 { ok: true }`

---

### `GET /auth/addresses` — List addresses

**Auth:** Protected  
**Response:** `200 { data: Address[] }`

```typescript
interface Address {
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
}
```

---

### `POST /auth/addresses` — Add address

**Auth:** Protected  
**Body:** `{ label, name, phone, line1, line2?, city, county }`  
**Response:** `201 { id: string }`

---

### `PUT /auth/addresses/:id` — Update address

**Auth:** Protected  
**Body:** Partial of address fields  
**Response:** `200 { ok: true }`

---

### `DELETE /auth/addresses/:id` — Delete address

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `POST /auth/addresses/:id/default` — Set default address

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `GET /auth/payment-methods` — List payment methods

**Auth:** Protected  
**Response:** `200 { data: PaymentMethod[] }`

```typescript
interface PaymentMethod {
  id: string
  type: 'mpesa' | 'mpesa_till' | 'airtel' | 'telkom' | 'card'
  label: string
  detail: string
  is_default: boolean
  created_at: string
}
```

---

### `POST /auth/payment-methods` — Add payment method

**Auth:** Protected  
**Body:** `{ type, label, detail }`  
**Response:** `201 { id: string }`

---

### `DELETE /auth/payment-methods/:id` — Delete payment method

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `POST /auth/payment-methods/:id/default` — Set default payment method

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `GET /auth/linked-accounts` — List linked accounts

**Auth:** Protected  
**Response:** `200 { data: Array<{ provider: 'google' | 'apple', email: string | null, connected_at: string }> }`

---

### `POST /auth/linked-accounts` — Link an account

**Auth:** Protected  
**Body:** `{ provider: 'google' | 'apple', token: string }`  
**Response:** `200 { ok: true }`

---

### `DELETE /auth/linked-accounts/:provider` — Unlink an account

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

## Listings Module (`/listings`)

### `GET /listings/feed` — Browse listing feed

**Auth:** Public

**Query Parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `city_id` | string | — | Filter by city |
| `category_id` | string | — | Filter by category |
| `min_price` | int | — | Minimum price (KES) |
| `max_price` | int | — | Maximum price (KES) |
| `condition` | enum | — | `new`, `like_new`, `good`, `fair` |
| `sort` | enum | `recency` | `recency`, `price_asc`, `price_desc` |
| `page` | int | `1` | Page number (min 1) |
| `page_size` | int | `20` | Items per page (max 50) |

**Response:** Paginated listings with seller profile data.

---

### `GET /listings/:id` — Get listing details

**Auth:** Public  
**Response:** Single listing with images array and seller profile.  
**Errors:** `not_found` (404)

---

### `POST /listings` — Create a listing or a draft

**Auth:** Protected. `store:listings.manage` in the shop (`listings.create`).

**Body** (`CreateListingInput`):
```typescript
{
  store_id: string
  status?: 'active' | 'draft'   // default 'active'
  title: string                 // 3–120 chars; a draft may have 1
  description?: string          // max 1000 chars
  category_id: string
  city_id: string
  price: number                 // integer, min 50 KES; optional for a draft
  condition: 'new' | 'like_new' | 'good' | 'fair'
  size?: string
  stock_quantity?: number       // 1–999, default 1
  vazi_eligible?: boolean
  package_size?: 'small' | 'medium' | 'large' | 'oversize'  // default: the category's
}
```

A draft is seen only by the shop's team until it is published.

**Response:** `201` — Created listing  
**Errors:** `invalid_input` (400), `invalid_category` (400), `invalid_city` (400), `store_forbidden` (403), `not_a_retail_shop` (403), `store_not_found` (404), `new_only_category` (409)

---

### `PUT /listings/:id` — Update listing

**Auth:** Protected. `store:listings.manage` in the listing's shop (`listings.update`).  
**Body** (`UpdateListingInput`): any of `title`, `description`, `category_id`, `city_id`, `price`, `condition`, `size`, `stock_quantity`, `vazi_eligible`, `package_size`, `tags` (up to 10, lower-case, 30 characters each; replaces the piece's tags, `[]` clears them). A draft may hold a short title or a price of 0; a live piece keeps a title of 3+ characters and a price of at least KES 50.  
**Errors:** `invalid_input` (400), `listing_immutable` (400, sold or removed), `store_forbidden` (403), `not_found` (404)

---

### `PATCH /listings/:id/status` — Change listing status

**Auth:** Protected. `store:listings.manage` in the listing's shop (`listings.updateStatus`).  
**Body:** `{ status: 'active' | 'sold' | 'removed' }`. Allowed: `draft` → `active` | `removed`, `active` → `sold` | `removed`.  
**Response:** `200 { ok: true, status }`  
**Errors:** `invalid_transition` (400), `store_forbidden` (403), `not_found` (404), `not_ready` (422: publishing a draft needs a title of 3+ letters, a price of at least KES 50 and at least one photo; the message names what is missing; `notReadyToPublish(error)`)

`GET /listings/:id` also returns `tags` (the seller's tags, in the order typed, `[]` when none), `stock_quantity`, `package_size` and `package_source` (`seller` or `category_default`). Drafts, sold and removed pieces are readable by the shop's team with `store:listings.read`.

---

### `GET /listings/stores/:storeId/inventory` — The shop's stock, for its team

**Auth:** Protected. `store:listings.read` (`stores.getInventory`).  
**Query:** `status?` (`draft` | `active` | `sold` | `removed` | `all`, default `all`: every status except removed), `q?` (part of the title), `page?`, `sort?` (`recent` default: last changed first; `newest`: last listed first; `price_asc`; `price_desc`; `name`: title, case-insensitive)  
**Response:** `InventoryPage` `{ data: InventoryItem[], counts: { draft, active, sold, removed }, page, page_size: 24, has_more }`. Each item has `id`, `title`, `price`, `condition`, `size`, `stock_quantity`, `status`, `category_id`, `city_id`, `created_at`, `updated_at`, `package_size`, `package_source`, `image_url`, `media`, `photo_count`. Most recently changed first.   Each item also has `category_name` (the name of `category_id`) and `last_order_at` (ISO 8601, the newest paid order holding the piece, or `null`), `views_7d` and `saves_7d` (views and wishlist saves in the last 7 days; `0` when none).
**Errors:** `invalid_input` (400), `store_forbidden` (403), `not_found` (404)

---
### `POST /listings/stores/:storeId/listings/bulk` - Change many pieces at once

**Auth:** Protected. `store:listings.manage` (`stores.bulkUpdateListings`).  
**Body:** `{ listing_ids: string[] (1 to 50, each once), status?: 'active' | 'sold' | 'removed', price?: number }`, at least one of `status` and `price`. The price is whole currency units, 0 to 10,000,000.  
**Response:** `{ results: [{ id, ok, status?, error? }], updated }`, in the order sent. Each piece follows the rules of `PUT /listings/:id` (price) and `PATCH /listings/:id/status` (status); one refusal does not block the others. With both fields the price applies first. A piece's `error` is `not_found`, `listing_immutable`, `invalid_input`, `use_variants`, `invalid_transition` or `not_ready`. The request is `200` for any valid body, even if every piece was refused.  
**By percent:** `percent` (whole, -90 to 100, not 0; alone, not with `price` or `status`) and `round_to` (one of the market's steps, default 1) reprice every piece by that percent, rounded to the nearest step, halves up. Each result has `old_price` and `new_price`; the answer adds `skipped`, `percent`, `round_to` and `floor` (the market's lowest live price). A piece is skipped, never clamped, with `under_floor`, `over_maximum`, `unpriced`, `unchanged`, `use_variants`, `listing_immutable` or `not_found`. A `round_to` the market does not offer is `400 invalid_input` with `reprice_steps`.  
**Errors:** `invalid_input` (400), `store_forbidden` (403), `not_found` (404)

---
### `GET | PUT | DELETE /listings/stores/:storeId/away` - Away mode

**Auth:** Protected. `store:settings.manage` (`stores.getAway`, `stores.setAway`, `stores.returnFromAway`).  
**PUT body:** `{ until }`, an ISO date-time after now and at most 30 days ahead.  
**Response:** `StoreAway` `{ accepting_orders, away_until, away_since, paused_until, open_orders }`. A shop goes away only with no open orders, and comes back by itself when `away_until` passes. `DELETE` brings it back early, and changes nothing for a shop that is not away. `paused_until` is a pause after cancellations, set by the platform.  
**Errors:** `invalid_input` (400), `invalid_away_date` (400), `store_forbidden` (403), `not_found` (404), `store_has_open_orders` (409, with `open_orders`)

While a shop is away or paused, `POST` and `PATCH /listings/cart/:listingId` answer `409 store_away` or `409 store_paused` with `{ store_id, away_until, paused_until }`, and `POST /orders/checkout` answers `409 store_away` with `stores: [{ store_id, reason, until }]` (`shopsNotTakingOrders` reads both). Its cart lines have no available units and `store_accepting_orders: false`. Its pieces leave the feed and search, while its store page (`accepting_orders`, `away_until`, `paused_until`) and listing pages (`store_accepting_orders`, `store_away_until`, `store_paused_until`) stay reachable.

---
### `DELETE /listings/:id` — Soft delete listing

**Auth:** Protected (owner only)  
**Response:** `200 { ok: true }`

---

### `GET /listings/seller/:seller_id` — Seller storefront

**Auth:** Public  
**Query:** `page?`, `page_size?`  
**Response:** `{ seller, listings, total, page, page_size, has_more }`  
**Errors:** `not_found` (404)

---

### `GET /listings/categories` — List categories

**Auth:** Public  
**Response:** `Array<{ id, name, slug, section, new_only }>`, fashion first, then by name. `section` is `'fashion'` or `'home'`. With `new_only: true`, creating or editing a listing in the category with a condition other than `new` is `409 new_only_category`.

These are the home page categories, the second level of the category tree. A listing may be placed on one of them or on any active category below it.

---

### `GET /listings/categories/tree` - The category tree

**Auth:** Public
**Response:** `{ data: CategoryTreeNode[] }`: Fashion and Home, each with `children` down to four levels, siblings in `position` order. Each node has `id, name, slug, section, new_only, parent_id, path, depth, position, status, image_url, listing_count, audience_counts, children`. `path` lists ids root first with a trailing slash. `new_only` is true when the node or one above it takes new items only. `image_url` is the node's picture, else a photo from its branch, else its parent's. `listing_count` counts active pieces in the branch (the Kids node also counts every piece whose audience is `girls`, `boys`, `baby` or `kids`), and `audience_counts` splits it by audience. Retired categories are left out. Counts may lag by a few minutes.
**SDK:** `sdk.listings.getCategoryTree()`

---

### `GET /listings/categories/:slug` - A category page

**Auth:** Public
**Path:** a slug or an id.
**Response:** `CategoryPage`: the node's fields (as in the tree, without `children`), `has_children`, `breadcrumbs: Array<{ id, name, slug }>` root first, and `children` (each with `has_children`, without its own children).
**Errors:** `not_found` (404): no such category, or retired.
**SDK:** `sdk.listings.getCategory(slug)`

### `GET /listings/categories/:slug/attributes` - What a category asks for

**Auth:** Public
**Query:** `audience?`: only the size systems offered for it.
**Response:** `CategoryAttributes`: `{ category_id, attributes, size_systems }`.
- Each attribute has `key, label, type, unit, filterable, can_be_option, depends_on, requirement, reason, values`.
  - `type` is `single`, `multi`, `text` or `number`.
  - `requirement` is `required`, `recommended` or `optional`.
  - `reason` explains a recommended one.
  - `values` are `{ id, slug, label, hex, parent_value_id }`. A model's `parent_value_id` is its brand's value id.
- Each size system has `id, label, short_label, audiences, values`. `audiences` is null when it is offered for everyone.

**Errors:** `not_found` (404), `invalid_input` (400, unknown audience).
**SDK:** `sdk.listings.getCategoryAttributes(slug, { audience })`

**Attributes on listings.** Creating or editing a listing takes `attributes` (by key) and `size_system_id`:
- **Values:** a value is a slug, a label or a common spelling of a list value. Anything else is kept as typed.
- **A brand not in the list:** send the text, `{ brand: 'Kiatu Bora' }`. It is kept as written, counts as the brand a required brand asks for, and comes back the same way on `GET /listings/:id` (`attributes`). It is not filterable until an operator adds it to the list, which files every earlier piece under it. A model typed under a typed brand is kept as written too.
- **Colour:** a colour must map to the palette. Send a custom name as `{ value: 'maroon', label: 'Wine red' }`.
- **Models:** a model is matched only among the chosen brand's models.
- **Editing:** only the attributes sent change, and `null` removes one.
- **Sizes:** with a `size_system_id`, `size` must be one of that system's values. Without one, `size` stays free text.
- **Changing category:** attributes the new category lacks are dropped, and a size system it does not offer is cleared.
- **Errors:**
  - `400 invalid_attributes`: an unknown attribute, too many values, or a colour off the palette.
  - `400 invalid_size`.
  - `422 not_ready` ("Add the brand first."): a live piece is missing a `required` attribute, on create, edit or publish.
- **`GET /listings/:id`:** also returns `details` (the "Details" rows, size first), `attributes` (the saved values in the input shape) and `size_system`.

**Options and variants.** `GET /listings/:id` also returns these fields:

- `options`: up to 3, in order, each with `values` (`id, label, value_id, hex, sellers_choice, image_url`).
- `variants`: each with `id, values, price, available, min_order, status, package_size`. `status` is `on_sale` or `not_offered`. `sku` is included only for the shop's team.
- `price_range`: `{ min, max }` across variants on sale, or null when none are on sale.

A listing with no options has exactly one variant. `GET /listings/cart` lines carry `variant_id`. Checkout refuses these, listing the lines:

- `409 variant_unavailable`: a variant that is not on sale.
- `409 below_minimum`: a line under its variant's minimum order.

`listing_unavailable` lines now include `variant_id`.

**Editing options and variants.** Each needs `store:listings.manage` on the listing's shop, and refuses a sold or removed piece (`400 listing_immutable`).

- `PUT /listings/:id/variants` → `{ options, variants, price_range }` (team view, with `sku`). Body `{ options, variants }`:
  - `options`: up to 3, each `{ label, attribute_id?, size_system_id?, values: [{ label, value_id?, hex?, sellers_choice? }] }` with 1 to 30 values. With `attribute_id`, every `value_id` must be one of that attribute's values; with `size_system_id`, every label must be a size in that system. `sellers_choice` is allowed on the first option only, on one value.
  - `variants`: 1 to 100, each `{ values, price, stock_quantity, min_order?, sku?, package_size?, status? }`. `values` holds one value label per option, in order; each combination at most once.
  - Saving again keeps ids: an option with the same label at the same position, a value with the same label, a variant with the same combination. Variants left out are archived and no longer returned.
  - The listing's `price` becomes the lowest price on sale and `stock_quantity` the total on sale.
  - `400 invalid_variants` with a message when the input does not hold together, including a live piece with no variant on sale. `422 not_ready` when a live piece has a variant on sale under KES 50.
- `PATCH /listings/:id/variants` → the same shape. Body `{ variants: [{ id, price?, stock_quantity?, min_order?, sku?, status? }] }`, 1 to 100. An id that is not a live variant of the listing is `400 invalid_variants`.
- `POST /listings/:id/option-values/:valueId/photo` (multipart `file`) → `201 { value_id, image_url }`. Only for a value of the first option (`400 not_first_option`). Photo errors are those of image upload.
- `POST /listings/:id/duplicate` → `201` the new draft listing, with the same details, options, variants, attributes and package size, without photos or flaws.
- `PUT /listings/:id` with `price` or `stock_quantity` is `409 use_variants` while the listing has more than one variant.

**Listing details.** Create and edit take, and `GET /listings/:id` returns:

- `measurements`: up to 8 `{ label (1 to 30), value (> 0, up to 1000), unit: 'cm' | 'in' }`. Always an array on read.
- `flaws`: up to 300 characters, or null. `flaw_photo_position`: 0 to 5, or null.
- `includes`: up to 10 strings of 1 to 40 characters. Always an array on read.

On edit, an empty list or empty string clears the field.

**Inventory variants.** Each `GET /listings/stores/:storeId/inventory` item has `variants`: `[{ id, values, label, price, stock_quantity, sku, status }]`, the live variants with their value labels (`label` is them joined by " / ").

**Cart lines per variant.** A cart line is one variant of a listing; the same piece in two colours is two lines.

- `POST /listings/cart/:listingId` takes `{ variant_id?, quantity? }`. Without `variant_id`, a listing with one variant takes it, and one with several is `400 variant_required`. The quantity defaults to the variant's minimum order. Refusals: `404 variant_not_found`, `409 variant_unavailable`, `400 below_minimum` (with `minimum`), `400 exceeds_stock` (with `max`). The answer carries `variant_id`. SDK: `cart.addLine`.
- `PATCH /listings/cart/:listingId` takes `{ variant_id?, quantity?, new_variant_id? }` (one of `quantity` and `new_variant_id` at least). `variant_id` names the line, and may be left out when the listing has one line in the cart (otherwise `400 variant_required`). `new_variant_id` changes the line's options in place; a line already holding that variant is joined into it. `404 not_in_cart` for a line that is not there. SDK: `cart.changeLine`.
- `DELETE /listings/cart/:listingId?variant_id=` removes one line; without `variant_id`, every line of the listing. SDK: `cart.removeLine`, `cart.remove`.
- `GET /listings/cart` lines carry `price` (the variant's), `available_quantity` (of the variant), `min_order`, `variant_status` (`on_sale`, `not_offered` or `gone`), `options` (`[{ label, value }]`), `variant_label` ("Black / 42"), `sellers_choice`, and `image_url` (the chosen colour's photo where it has one). `cartLineAvailability` reads a line whose variant is not on sale as `unavailable`.
- Basket quotes (`POST /logistics/basket-quotes`) take `variant_id` on each item; two items may name the same listing with different variants.

**Order lines.** `GET /orders/history` items, and `items` on `GET /orders/:id` (for the buyer as for the shop), carry `options` and `variant_label`; the shop's view also carries `variant_id` and `sku`. Invoices and receipts name each line with its options.

**Reviews.** `GET /listings/stores/:storeId/reviews` items carry `bought`: `[{ listing_id, title, options, variant_label }]` for the order reviewed. Filters `?rating=1..5&with_photos=1&topic=fit|delivery` combine; the answer adds `filter_counts: { with_photos, fit, delivery }` (over all visible reviews) and `filtered_total`, and each review `photos: [{ url }]` and `topics`. `POST /listings/stores/:storeId/reviews` takes `photos` (up to 5 URLs from `POST /listings/uploads` of the same buyer; otherwise `400 invalid_photo`). SDK: `reviews.list(storeId, { rating, with_photos, topic, page })`.

**Size charts.** Create and edit take `size_chart`: `{ system_id?, unit: 'cm' | 'in', columns, rows: [{ size, values }] }`, with 1 to 6 columns of up to 24 characters, 1 to 30 rows, each size once, and one value (a number above 0 up to 1000, or null) per column. `null` clears it; a chart that does not hold together is `400 invalid_input`. `GET /listings/:id` returns `size_chart` or null. `GET /listings/size-charts/:systemId/template` returns a chart to start from (`404` for One size). SDK: `listings.getSizeChartTemplate`.

**Choosing a variant.** Pure helpers for pickers and links: `variantForSelection`, `valueState` (`available`, `sold_out`, `not_available`), `initialSelection`, `firstUnchosenOption`, `selectionFromParams` and `selectionToParams` (links like `?colour=black&size=42`, keys and values written by `linkSlug`).

**Search.** `GET /search` reads the query and answers:

- **Query parameters:** `q` (up to 100 characters; optional with `category_id`, `attributes` or `size`), `city_id`, `category_id` (its whole branch), `min_price`, `max_price`, `condition`, `audience`, `attributes` (`brand:nike,colour:black`; a colour also matches a variant on sale in it), `size` (the listing's, or a variant's on sale), `ignore` (parts to leave out: `category`, `brand`, `model`, `colour:<slug>` or `colour`, `size`, `condition`, `audience`, `price`), `exact=1` (no correction), `sort` (`relevance`, `recency`, `price_asc`, `price_desc`, `sti`), `page`, `page_size` (up to 50).
- **Reading the query:** categories, brands, models, colours, sizes (`size 42`, `eu 42`, `xl`), conditions (`brand new`, `mtumba`), who it is for (`ladies`, `watoto`) and prices (`under 2000`, `2k-3k`, `over 500`). English, Swahili and Sheng words are read through a synonym dictionary, and brands and models by their aliases. What is left is searched as text, by keyword and by meaning.
- **Answer:**
  - `data`: one result per listing. Each carries `swatches` (up to 5 colours of its colour option) and `more_swatches`. With size or colour filters, `match` gives the cheapest matching variant on sale, its price and photo.
  - `total`, `page`, `page_size`, `has_more`.
  - `search_id`: names a first page, for `GET /search/click?search_id=&listing_id=` (always `204`).
  - `understood`: `{ category, brand, model, colours, size, conditions, audience, min_price, max_price, words }`.
  - `corrected`: `{ from, to }` when a word matching no listing was corrected, or null.
  - `relaxed`: `{ dropped, message }` when nothing matched everything and a part was dropped (`price`, `size`, `colour`, `model`, `condition`, `brand`, then `words`), or null.
  - `facets` (first page): `categories`, `brands`, `colours`, `sizes`, `conditions` and `price_bands`, each with counts.
- Sold-out listings and listings of shops that take no orders never appear.
- `GET /search/autocomplete?q=` → `{ suggestions, items }`. `items` are `{ kind: 'collection' | 'category' | 'brand' | 'model' | 'query', label, slug, query }`; `suggestions` holds their labels.
- **Deals** (public): `GET /listings/deals[?market=][&category_id=][&min_drop=5][&page=][&page_size=24]` → `{ data: Deal[], total, page, page_size, has_more, window_days: 14 }`, biggest drop first; each `Deal` is a listing card with `was_price`, `drop_percent` and `dropped_at`. `GET /listings/wishlists` items carry `price_at_save`, `current_price`, `drop_percent` and `sold`. SDK: `listings.getDeals`, `wishlists.list`.
- **Shop sections** (public): `GET /listings/stores/:storeId/sections` → `{ sections: [{ key, category, total, data }], total, more_sections }` (`new` first, then the shop's categories from the tree, biggest first, at most 8 of up to 12 cards); `?section=<key>&page=` → one section in pages of 24. SDK: `stores.getSections`, `stores.getSection`.
- **Saved searches** (session needed): `GET /search/saved[?market=]` → `{ data: SavedSearch[] }`; `POST /search/saved` `{ market, query?, filters?, alert_on? }` → `201 { data, status: 'saved' }` or `200 { data, status: 'already_saved' }`; `PATCH /search/saved/:id` `{ alert_on?, seen? }`; `DELETE /search/saved/:id`. `new_count` is the pieces listed since the search was opened (refreshed daily, at most 99). Errors: `400 invalid_input`, `404 market_not_found`, `404 not_found`, `409 saved_search_limit` (30 per market). SDK: `search.savedSearches`.
- **Recently viewed** (session needed): `POST /listings/recently-viewed/:listingId` → `{ ok, stored, mode }`; `GET /listings/recently-viewed` → `{ data: RecentlyViewedItem[], mode, retention_days: 7 }` (newest first, at most 20, on sale); `DELETE /listings/recently-viewed`. `mode: 'device'` (a platform setting) means the server keeps nothing: keep the row on the device. SDK: `listings.recordView`, `getRecentlyViewed`, `clearRecentlyViewed`.
- **SDK:** `search.query` (`ignore` as an array, `exact` as a boolean), `search.suggest`, `search.click`, and `understoodChips(understanding)` for removable chips.

**Pop-up alerts.** Alerts that show over the page, one at a time, until handled.

- `GET /notify/notifications/flash?surface=web|mobile|console` → `{ data, enabled }`: pending alerts for the surface in queue order (security and approvals first, then oldest). Each is a stream item with `flash: { kind, surfaces, requiresAnswer, answers, expiresAt, state, answer }`. `enabled` is false, and `data` empty, while pop-ups are off.
- `POST /notify/notifications/flash/:id/resolve` `{ answer?, surface }` → `{ item, unread, signed_out?, next }`. Without `answer` it dismisses one that needs none. Handled once: every surface gets `flash_resolved` on the stream. A new-sign-in alert answered `secure` signs that new session out (`signed_out`) and sends the client to `next.route`. Errors: `404 not_found`, `409 already_resolved`, `400 answer_required`, `400 unknown_answer`, `400 answer_on_device` (approvals are answered with `/auth/2fa/approvals/:id/answer`).
- **SDK:** `notifications.listFlashes`, `notifications.resolveFlash`.

**App approval (2FA method `app`).** A sign-in is approved by tapping, on a signed-in app install, the number the signing-in screen shows.

- **Approver devices.** `GET /auth/2fa/approvers` → `{ data, available }`. `POST /auth/2fa/approvers` `{ install_id, public_key, name, model?, platform?, signature }` registers an install: `public_key` is an ECDSA P-256 key (SubjectPublicKeyInfo, base64) and `signature` signs `mitumba-approver-register.<userId>.<install_id>` (SHA-256; raw r||s or DER; base64 or base64url). The first install is primary; at most 5 (`409 too_many_approvers`). `DELETE /auth/2fa/approvers/:id` `{ code? | password? }` needs a fresh second factor (`403 invalid_code`). `POST /auth/2fa/approvers/self/remove` `{ install_id, signature }` (over `mitumba-approver-remove.<userId>.<install_id>`) on signing out. `POST /auth/2fa/app/enable` turns 2FA on with app approval → `{ ok, backup_codes }` (`400 no_approver`).
- **Signing in.** `requires_2fa` answers may list a method of type `app`. `POST /auth/2fa/login/approval/start` `{ temp_token }` → `{ approval_id, number, expires_at }` (2 minutes). Errors: `401 expired`, `400 not_configured`, `429 too_many_approvals` (3 per 15 minutes), `503 approval_unavailable` (offer another method). `GET /auth/2fa/login/approval/:id?temp_token=` waits about 20 seconds → `{ status: 'pending' }`, `{ status: 'approved', access_token, refresh_token, expires_in }` (once; then `409 already_used`), `{ status: 'refused', reason }` (`wrong_number` or `denied`; the sign-in ends) or `{ status: 'expired' }`.
- **On the device.** `GET /auth/2fa/approvals/pending?install_id=` → `{ data: [{ id, numbers, nonce, device, location, expires_at }] }`. `POST /auth/2fa/approvals/:id/answer` `{ install_id, choice: <number> | 'deny', signature }`, signing `mitumba-approval.<id>.<choice>.<nonce>` → `{ status: 'approved' }` or `{ status: 'refused', reason }`. Errors: `403 not_an_approver`, `404 not_found`, `409 already_answered`, `410 expired`, `400 invalid_signature`. The approval pop-up (kind `approval`, answers `a`, `b`, `c`, `deny`) comes down on every device.
- Sessions approved this way have strength `app_approval`, between `totp` and `passkey`.
- **SDK:** `appApproval.start`, `wait` (stores the session), `pending`, `answer`, `listDevices`, `registerDevice`, `removeDevice`, `removeThisDevice`, `enable`; `approverMessages` builds the signed strings.

**Service updates (admin).** `GET /admin/service-updates` (`admin:read`). `POST /admin/service-updates` `{ title, body, audience: 'everyone' | 'buyers' | 'sellers' | 'county', county?, duration_hours? }` (6 by default, at most 168; `broadcast:send`): a pop-up on every surface; one to everyone is `pending_approval` until another operator calls `POST /admin/service-updates/:id/approve` (`403 second_approver_required` for its author). `/reject`, `/end` (its pop-up comes down) and `POST /admin/service-updates/test` (to the caller only). Errors: `400 invalid_input`, `404 not_found`, `409 not_pending` or `not_live`, `413 audience_too_large`, `503 notifications_unavailable`. **SDK:** `admin.listServiceUpdates`, `createServiceUpdate`, `testServiceUpdate`, `approveServiceUpdate`, `rejectServiceUpdate`, `endServiceUpdate`.

**Feed swatches.** Each `GET /listings/feed` listing carries `swatches` (up to 5 colours of its colour option: `{ label, hex, image_url }`) and `more_swatches`, as search results do.

**Collections.** A collection is a saved search with its own page: a category branch plus filters. Its results are always live.

- `GET /search/collections?featured=1` → `{ data: Collection[] }`, featured collections in order. `?category=<id or slug>` gives those of the category's branch (on it, under it or above it). With neither, every active collection.
- `GET /search/collections/:slug` takes `ignore` (filters to leave out: `category`, an attribute key such as `brand`, `colour:<slug>` or `colour`, `size`, `audience`, `condition`, `price`, `words`), `sort`, `page`, `page_size` (up to 50). It answers `{ collection, chips, data, total, page, page_size, has_more, facets }`; `chips` are `{ part, label }`, `part` being what `ignore` takes. A retired or unknown collection is `404 not_found`.
- `GET /search` adds `collections` (up to 4) on a first page that was relaxed or found fewer than 3. `GET /search/autocomplete` items may have `kind: 'collection'`, listed first; open them by `slug`.
- **Admin:** `GET /admin/collections` (`admin:read`); `POST /admin/collections`, `PATCH /admin/collections/:id`, `PUT /admin/collections/order` (`{ ids }`), `POST /admin/collections/:id/retire` and `/restore` (`categories:manage`). Filters: `{ attributes, audiences, conditions, min_price, max_price, size, q }`, unknown keys refused. Errors: `400 invalid_input`, `404 not_found`, `409 slug_taken`.
- **SDK:** `search.collections`, `search.collection`; `admin.listCollections`, `createCollection`, `updateCollection`, `orderCollections`, `retireCollection`, `restoreCollection`.

**Category suggestions.** A shop that finds no category for a piece suggests one.

- `POST /listings/category-suggestions` `{ store_id, name, parent_id?, note?, listing_id? }` (a member with `store:listings.manage`) answers 201 `CategorySuggestion`: `{ id, store_id, name, parent_id, parent_name, note, listing_id, status, category_id, category_name, decision_note, created_at, decided_at }`. `name` is 2 to 60 characters, `note` at most 280. Errors: `400 invalid_input`, `403` (not allowed for the shop), `404 parent_not_found` (unknown or retired parent), `404 listing_not_found` (not the shop's), `409 already_suggested` (an open one with the same name, any case), `409 too_many_pending` (10 open).
- `GET /listings/category-suggestions?store_id=` (any member) answers `{ data: CategorySuggestion[] }`, newest first, at most 50.
- `status` is `pending`, `added` (a new category was made), `existing` (use a category that already fits) or `declined`. `category_id` and `category_name` name the category to use.
- **Admin:** `GET /admin/category-suggestions?status=pending|decided|all` (`admin:read`; pending by default, oldest first; decided newest first; at most 200) answers `{ data: AdminCategorySuggestion[] }`, adding `store_name`, `seller_id` and `parent_path` (names, root first). `POST /admin/category-suggestions/:id/decide` (`categories:manage`) takes `{ outcome: 'added', category: CreateCategoryInput, note? }`, `{ outcome: 'existing', category_id, note? }` or `{ outcome: 'declined', note? }` and answers the `AdminCategorySuggestion`. Errors: `400 invalid_input`, `404 not_found`, `404 category_not_found`, `409 retired_category`, `409 already_decided`, and the category create errors (such as `409 slug_taken`) for `added`.
- **SDK:** `listings.suggestCategory`, `listings.categorySuggestions`; `admin.listCategorySuggestions`, `admin.decideCategorySuggestion`.

**Moderation of a listing's variants (admin).** `GET /admin/listings/:id` (`admin:read`) answers `ModerationListing`: the listing with `images` (`{ position, url }`), `options` (`{ id, name, position, values: [{ id, label, hex, image_url, sellers_choice }] }`) and live `variants` (`{ id, label, sku, price, stock, status }`). `POST /admin/listings/:id/option-values/:valueId/remove-photo` `{ reason }` (3 to 280 characters; `listings:moderate`) removes one option value's photo and answers `{ ok: true }`; the listing stays on sale. Errors: `400 invalid_input`, `404 not_found` (unknown listing, a value of another listing, or a value without a photo). **SDK:** `admin.getModerationListing`, `admin.removeOptionValuePhoto`.

**Category and collection pictures (admin).** `POST /admin/categories/:id/picture` and `POST /admin/collections/:id/picture` (`categories:manage`) take multipart/form-data with one field `file`: a WebP, JPEG or PNG of at most 2 MB, its type read from the bytes. The picture is stored under a new versioned address, `image_url` is set to it (the previous file is kept), and the updated category or collection is answered. Errors: `400 file_required`, `empty_file`, `invalid_image`, `image_too_large`; `404 not_found` (unknown or retired); `503 storage_unavailable`. **SDK:** `admin.uploadCategoryPicture(categoryId, file)`, `admin.uploadCollectionPicture(id, file)`.

**Search console (admin).** `GET /admin/search/synonyms` (`admin:read`) answers `{ data: [{ term, canonical, created_at }] }`; `POST /admin/search/synonyms` `{ term, canonical }` answers 201 `{ term, canonical }`; `DELETE /admin/search/synonyms/:term` answers `{ ok: true }`. `GET /admin/search/ranking` answers `{ weights, updated_at }` (`weights` null until set); `PUT /admin/search/ranking` takes every weight (`relevance`, `trust`, `freshness`, `stock`, `photos`, `conversion`, each 0 to 10). `GET /admin/search/report?days=` (1 to 90, 7 by default) answers `{ since, searches, zero_results, clicked, corrected, relaxed, zero_result_queries: [{ query, searches }], low_click_queries: [{ query, searches, clicks }] }`. Writes need `categories:manage`. **SDK:** `admin.listSearchSynonyms`, `saveSearchSynonym`, `deleteSearchSynonym`, `getSearchRanking`, `saveSearchRanking`, `getSearchReport`.

**Attribute filters.** `GET /listings/feed` and `GET /search` take `attributes=key:slug,...`. Values of one attribute match any of them, and different attributes must all match. The SDK takes `attributes: { brand: 'nike', colour: ['black', 'white'] }`. A malformed value is `400 invalid_input`.

**Category filters.** `category_id` on `GET /listings/feed` and `GET /search` takes an id or a slug and matches the whole branch: Shoes includes Sneakers. On the Kids category it also matches every piece for a child. An unknown category matches nothing. Both also take `audience`: one of `women`, `men`, `unisex`, `girls`, `boys`, `baby`, `kids`, or several joined by commas (`women,unisex`); any other value is `400 invalid_input`. The SDK accepts a single audience or an array.

**Audience on listings.** A fashion listing has `audience`. When creating or editing, send one of `women`, `men`, `unisex`, `girls`, `boys`, `baby`; without one, a listing gets `women` under Dresses, `kids` under Kids and `unisex` elsewhere. Home textiles have `audience: null`, and sending one is `400 audience_not_applicable`. Creating or editing a listing on Fashion or Home itself is `400 category_too_broad`, and on a retired category `409 retired_category` (a piece on a category retired since must be moved when next edited).

---

### `GET /listings/cities` — List supported cities

**Auth:** Public  
**Response:** `Array<{ id, name, delivery_fee }>`

---

### `POST /listings/:id/images/presign` — Get image upload slot

**Auth:** Protected (owner only)  
**Body:** `{ index: number }` _(0–9)_  
**Response:** `201 { r2_key: string, image_id: string }`

---

### `POST /listings/bales/:baleId/images/presign` — Get bale image upload slot

**Auth:** Protected (owning wholesale store only)  
**Body:** `{ index: number }` _(slot 0 is the cover)_  
**Response:** `201 { r2_key: string, image_id: string }`  
**SDK:** `sdk.wholesale.presignBaleImage(baleId, index)`

---

### `POST /listings/bales/:baleId/images/upload` — Upload a bale image

**Auth:** Protected (owning wholesale store only)  
**Body:** `multipart/form-data` with `file` and `index` fields _(slot 0 is the cover)_  
**Response:** `201 { r2_key: string, image_id: string, url: string }`  
**SDK:** `sdk.wholesale.uploadBaleImage(baleId, file, index)`

---

### Bales on the category catalogue

A bale sits on a leaf of the bale category tree and has attributes, options and variants.

- **Categories.**
  - `GET /listings/wholesale/categories` returns `{ data: CategoryTreeNode[] }`: the bale tree, with `listing_count` counting active bales.
  - `GET /listings/wholesale/categories/:id/attributes` returns `CategoryAttributes`: the node's attributes (`grade`, `bale_type`, `origin`, `season`, `size_spread`, `labels`, `defect_rate`, `packaging`, `brand`, `material`, `pattern`) with requirements and values, and the `bale-kg` weights. A node outside the bale tree is `404 not_found`.
- **Creating.** `POST /listings/bales` takes:
  - `{ title, category_id, description?, attributes?, contents?, flaws?, flaw_photo_position?, includes?, arrived_on?, depot_id?, city_id?, status?, options?, variants? }`.
  - `contents` is `[{ label, share }]`, with shares adding up to 100.
  - Options are `{ label, attribute_id?, size_system_id?, values: [{ label, value_id? }] }`. An attribute value is matched from its label when `value_id` is omitted.
  - Variants are `{ values, price, stock_quantity, min_order?, sku?, weight_kg?, est_pieces_min?, est_pieces_max?, status? }`. The weight comes from a Weight option's value ("45 kg") when omitted.
  - It answers `201 { id, status }`. A bale is a `draft` unless `status` says otherwise.
  - To publish, a bale needs the required attributes (a `grade` option counts), a variant on sale, and `contents` on a mixed leaf (`*-mixed`, `bale-mixed-*`). Otherwise the answer is `422 not_ready`.
  - The earlier body `{ title, category, grade, weight_kg, price_minor, ... }` still creates a published bale with one variant.
- **Editing.**
  - `PATCH /listings/bales/:id` takes the same details. Only what is sent changes, and `null` removes an attribute. `price_minor` and `moq` set those of a bale with one variant. A refused request changes nothing.
  - `PUT /listings/bales/:id/variants` takes `{ options, variants }`: up to 3 options, 30 values each and 100 variants. What still exists keeps its id, and a combination that went is archived. It answers the bale.
  - `PATCH /listings/bales/:id/variants` takes `{ variants: [{ id, price?, stock_quantity?, min_order?, sku?, weight_kg?, est_pieces_min?, est_pieces_max?, status? }] }`.
  - `POST` and `DELETE /listings/bales/:id/option-values/:valueId/image` add or remove an option value's photo (multipart `file`).
- **Reading.**
  - `GET /listings/bales/:id` returns the bale's fields, `category_path`, `available`, `price_per_kg`, `landed`, `options` (values with `image_url` and a grade's `line`), `variants` (with `available`, `price_per_kg`, `price_per_piece` and `landed`), `details` (rows with a grade's `line`), `attributes`, `images` and `store`.
  - Lists carry the same fields without options, variants and details.
  - **Landed price.** `landed` on a bale and on each variant is `{ per_kg_minor, freight_minor, county_name }` or `null`. For a signed-in caller with a default saved address whose county is known, it is (the variant's price + the cheapest freight of one bale to that county) / the variant's `weight_kg`, rounded to the nearest whole KES; `freight_minor` is that freight in whole KES. A bale's `landed` is its cheapest variant's, the one `price_per_kg` is taken from. It is `null` when signed out, with no default address or an unknown county, for a bale whose depot has no county (pickup only), when no carrier serves the lane, and when the estimate is unavailable. A read never fails because of it. The SDK type is `BaleLandedPrice`.
  - The earlier fields (`category` name, `grade`, `bale_type`, `weight_kg`, `origin`, `est_pieces`) are still returned, taken from the cheapest variant on sale.
- **Feed.** `GET /listings/wholesale/feed` takes:
  - `category`: an id or slug, matching its whole branch.
  - Attribute filters: `grade`, `origin`, `bale_type`, `season`, `size_spread`, `labels`. Each takes slugs, labels or common spellings joined by commas. `grade` also takes `Cream`, `A`, `B` and `C`. A value that matches nothing matches no bale.
  - `min_price`, `max_price`, `min_weight`, `max_weight`, `city_id`, `q`.
  - `sort`: `newest`, `price_asc`, `price_desc` or `landed`. `landed` ranks the newest 100 matching bales by `landed.per_kg_minor`, cheapest first, bales with no `landed` after them, then pages with `limit` and `offset`. Where the caller's county is not known it is the same as `newest`.
  - `limit` (up to 48) and `offset`.
- **Orders.**
  - `POST /listings/bale-orders` takes `{ bale_id, variant_id?, qty?, fulfillment }`. `variant_id` is needed when the bale has more than one variant on sale. The quantity defaults to the variant's minimum.
  - It answers `201 { id, variant_id, qty, total_minor, bpf_minor, amount_due_minor, freight_minor, pay_by }`.
  - Unpaid orders hold their bales for 30 minutes. `pay_by` is when the hold ends: pay before it with a Mitumba Pay session for the order (`source: { type: 'order', id }`). After it every payment route refuses the order (`order_not_payable`), and the buyer orders again.
  - A bale order also carries `pay_by` (null unless it awaits payment) and `hold_ended`.
  - Errors: `400 variant_required`, `variant_unavailable`, `below_minimum`; `409 not_enough_stock` (with `available`).
  - Orders carry `variant_id` and `variant`: `{ label, options: [{ label, value }], weight_kg, est_pieces_min, est_pieces_max, sku, price }`.
- **SDK:** `wholesale.baleCategories`, `baleCategoryAttributes`, `createBale`, `updateBale`, `setBaleVariants`, `updateBaleVariants`, `uploadBaleOptionValueImage`, `removeBaleOptionValueImage`, `wholesaleFeed`, `createBaleOrder`.

### Depots and bale delivery quotes

- **Depot county.** A depot carries `region_id`: the county it dispatches from, a region id from `markets.regions('KE')`, or null when not set. `GET /listings/wholesale/store` returns it on each depot.
  - `POST /listings/wholesale/store/depots` takes `{ name, address?, city_id?, region_id?, opening_hours?, is_primary? }` and answers `201 { id, region_id, opening_hours, opening_hours_text }`.
  - `PATCH /listings/wholesale/store/depots/:id` takes `{ region_id?, opening_hours? }`, at least one (a field left out stays, null clears it), and answers `{ id, region_id, opening_hours, opening_hours_text }`. The depot must belong to the caller's store.
  - **Opening hours.** `opening_hours` is `{ mon, tue, wed, thu, fri, sat, sun }`, each `{ open, close }` (24-hour `HH:MM`, close after open) or null for closed. A write may leave days out (closed) but needs one open day; reads return every day. `opening_hours_text` is the same on one line (`Mon-Sat 7:00-19:00`). Both are null when the depot has not said, and are on each depot of `GET /listings/wholesale/store`. A bad week is `400 invalid_input`.
  - Auth: store team with `store:settings.manage`.
  - Errors: `400 invalid_region` (not one of the market's region ids); `400 invalid_input`; `404 depot_not_found` (update).
- **Quote delivery.** `POST /logistics/bale-quotes` (signed in) prices delivering `qty` bales of one variant before any order. Stock is not checked.
  - Body: `{ bale_id, variant_id, qty, address_id }` or `{ bale_id, variant_id, qty, destination }`, exactly one of the two. `qty` is a whole number from 1 to 20. `destination` is `{ type: 'address', address_id }` or `{ type: 'point', latitude, longitude, region? }`.
  - Answer: `{ options, band, pieces, weight_kg }`. `band` is `freight_50`, `freight_100` or `freight_200`. Each option is `{ quote_id, carrier, carrier_name, method, per_bale, total, eta_days?, expires_at, hub? }`.
  - `per_bale` and `total` are `{ currency, minor_units }`, like checkout amounts. `eta_days` is `{ min_days, max_days }`. `hub` is `{ node_id, name, address, latitude, longitude, opening_hours? }`, present for hub methods.
  - When nothing can be offered the answer is `{ options: [], reason, pieces, weight_kg }` with `reason` `not_served` or `too_heavy`. This is a result, not an error.
  - Errors: `400 invalid_input`; `401 unauthorized`; `404 bale_not_found`, `variant_not_found`, `address_not_found`; `409 origin_not_set` (the wholesaler has not set a dispatch county), `409 bale_weight_invalid`.
- **SDK:** `wholesale.addDepot`, `updateDepot`, `quoteBaleDelivery`; `WholesaleDepot.region_id`, `AddDepotInput.region_id`, `DepotRegion`, `BaleDeliveryQuoteInput`, `BaleDeliveryQuotes`, `BaleDeliveryOption`.

### Bale order delivery and parcel

- **Ordering with delivery.** `POST /listings/bale-orders` also takes `delivery_quote_id` (a `quote_id` from `POST /logistics/bale-quotes`) and `address_id`. A `courier` order needs both; a `pickup` order takes neither. The `201` adds `freight_minor` (null for pickup); `amount_due_minor` includes it.
  - Errors: `400 delivery_required` (courier without both), `400 delivery_not_allowed` (pickup with either); `404 address_not_found`; `422 bale_quote_invalid`; `409 bale_quote_expired`, `409 bale_quote_claimed`, `409 delivery_unavailable`; `503 delivery_unavailable`.
- **Reads.** `GET /listings/bale-orders/:id`, `GET /listings/bale-orders/mine` and `GET /listings/wholesale/orders` return, on each order:
  - `freight_minor`: number or null. `amount_due_minor`: number.
  - `delivery`: null for pickup, else `{ quote_id, carrier, tier, method, band, per_bale_minor, freight_minor, hub, address }`. `tier` is `counter` or `api`. `hub` is `{ node_id, name, address }` or null. `address` is `{ name, phone, line1, line2, city, county, region_id }`.
  - `parcel`: null for pickup and until the parcel opens after payment, else `{ id, status, carrier, carrier_name, waybill_number, tracking_number, tracking_url, tracking_website }`. `status` is `created`, `awaiting_dropoff`, `in_transit`, `out_for_delivery`, `action_required`, `delivered`, `returned`, `cancelled` or `lost`.
  - Store views (the store team) add `freight_reimbursement_minor` and `parcel_step`: `handover` (counter carrier: record the waybill and fare), `ready` (API carrier: mark the parcel ready), `wait` (the parcel is not open yet), or null.
- **Dispatch.** `POST /listings/bale-orders/:id/transition` with `dispatch` answers `409 follows_parcel` for a courier order: the parcel moves the order.
  - `GET /listings/bale-orders/:id` for the store team also has `payout` (`{ state, amount_minor, releasable_from, paid_at }`, the states of the earnings list, or null), `depot` (`{ name, address, county }` or null) and `tags` (`{ order_ref, count, bale_title, variant_label, weight_kg, fulfillment, from, to }`: what a parcel tag is printed from, one per bale).
- **SDK:** `wholesale.createBaleOrder` (`CreateBaleOrderInput.delivery_quote_id`, `address_id`; `CreatedBaleOrder.freight_minor`); `BaleOrder.freight_minor`, `delivery`, `parcel`, `parcel_step`, `freight_reimbursement_minor`; `BaleOrderDelivery`, `BaleOrderParcel`, `BaleOrderParcelStatus`, `BaleParcelStep`.

### Requests for quotes

A buyer asks wholesalers for a price on bales; each answers with a quote or declines. The order from a quote is a normal bale order.

- **Ask.** `POST /listings/bale-requests` (authenticated) takes `{ bale_id?, variant_id?, category_id?, grade?, qty?, kg?, address_id, needed_by, note? }`.
  - Name either `bale_id` (that bale's wholesaler is asked) or `category_id`, a node of the bale tree. For a category, up to 5 wholesalers with live bales in it are asked: the most live bales first, then verified, then STI, then the newest bale. The caller's own stores are never asked. `grade` (`Cream`, `A`, `B`, `C`) goes with a category only.
  - Give `qty` in bales, or `kg` for a named bale: bales = kg / the variant's weight, rounded up (`variant_id` is needed when the bale has several variants).
  - `address_id` is a saved address of the caller; its county is the destination. `needed_by` is `YYYY-MM-DD`, today to a year away.
  - `est_value_minor` is the variant's price × the quantity for a bale, or the quantity × the cheapest live price per kg in the category × that bale's weight. From `BALE_BUYER_PROFILE_FROM_KES` it needs the business buyer profile.
  - A request is open for 7 days. A caller may have 5 open.
  - `201` returns a `BaleQuoteRequest`: `{ id, kind, status, subject, bale_id, variant_id, category_id, grade_value_id, qty_bales, qty_kg, destination_county, needed_by, note, est_value_minor, expires_at, created_at, accepted_quote_id, targets, quotes, live_quotes, order_id }`. `status` is `open`, `accepted`, `cancelled` or `expired`; an open request past `expires_at` reads as `expired`.
  - Errors: `400 invalid_input`, `invalid_needed_by`, `county_unknown`, `bale_unavailable`, `own_bale`, `variant_unavailable`, `variant_required`; `404 address_not_found`, `category_not_found`; `409 too_many_requests`, `buyer_profile_required` (with `from_minor`); `422 no_wholesalers`.
- **Read.** `GET /listings/bale-requests/mine` returns `{ data: BaleQuoteRequest[] }`, newest first. `GET /listings/bale-requests/:id` returns the request with `quotes` and `wholesalers`. `quotes` is cheapest first, each with `store: { id, name, slug, verified }`, `bale_title` and `message_url` (a link into the existing conversation with the store). `wholesalers` is `[{ store_id, name, status, decline_note, message_url }]`. Only the buyer who asked can read it: others get `404 request_not_found`.
- **Cancel.** `POST /listings/bale-requests/:id/cancel` returns `{ id, status: 'cancelled' }`, and live quotes end. `409 request_closed` when the request has ended.
- **Quotes.** `{ id, request_id, store_id, bale_id, variant_id, qty, unit_minor, total_minor, fulfilment, note, valid_until, status, created_at }`. `fulfilment` is `pickup`, `courier` or `both`. `status` is `live`, `accepted`, `replaced` (the store sent a newer one), `superseded` (another quote was chosen, or the request was cancelled) or `expired`. A live quote past `valid_until`, or whose request ended, reads as `expired`.
- **Accept.** `POST /listings/bale-quotes/:id/accept` (optional `{ fulfillment }`) checks the quote and returns `{ quote_id, request_id, bale_id, variant_id, qty, unit_minor, total_minor, fulfilment, valid_until, available }`. It places no order.
  - The order is placed with `POST /listings/bale-orders` and `quote_id`. The order takes the quote's variant, quantity and unit price, even if the listed price has changed since. `variant_id` and `qty`, when sent, must match the quote. Delivery, the 30-minute hold, the stock check, payment and fees are those of any bale order.
  - The first order from a quote closes the request and supersedes the other quotes. If that order is cancelled or its hold ends unpaid, the quote can be ordered again while it is valid.
  - Errors (accept and order): `400 fulfilment_not_offered`; `404 quote_not_found`; `409 quote_expired`, `quote_superseded`, `quote_taken` (an active order holds it), `request_closed`, `not_enough_stock` (with `available`); `422 quote_mismatch` (order only).
- **Store.** For the store's team. Name the store with `X-Mitumba-Wholesale-Store-Id` when on several teams.
  - `GET /listings/wholesale/requests?status=&kind=&id=&limit=&offset=` (`store:orders.read`). `status` is `open` (the default: can still be answered), `quoted`, `declined`, `closed` or `all`. Each request adds `buyer: { display_name, business_name, county }` (never a phone or an address), `target_status` (`pending`, `quoted`, `declined`, `closed`), `decline_note`, `my_quote` and `can_answer`. Requests not sent to the store are not listed.
  - `POST /listings/wholesale/requests/:id/quote` (`store:orders.fulfil`) takes `{ variant_id, qty, unit_minor, fulfilment, validity_hours, allow_above_listing?, note? }` and returns the quote (`201`).
    - The variant must be one of the store's live bales, in the category (and grade) asked, or the bale (and variant) asked.
    - `validity_hours` is 24 to 168, cut short at the request's expiry.
    - A price above the variant's listed price needs `allow_above_listing: true`.
    - A new quote replaces the store's earlier one.
    - Errors: `400 invalid_validity`, `variant_unavailable`, `below_minimum`; `404 request_not_found` (also for a request not sent to the store); `409 request_closed`, `not_enough_stock`; `422 quote_mismatch`, `above_listing_price` (with `listing_minor`).
  - `POST /listings/wholesale/requests/:id/decline` (`store:orders.fulfil`) takes `{ note? }` and returns `{ id, target_status: 'declined' }`. It takes back the store's live quote. A store that declined may quote later while the request is open.
- **Notifications:** `bale_request.received` (store team), `bale_request.quote_received` and `bale_request.expired` (buyer), `bale_request.quote_accepted` and `bale_request.quote_superseded` (store team).
- **Request list extras.** `myQuoteRequests` also gives each request `cheapest_quote` (`{ id, store_id, store_name, unit_minor, total_minor, valid_until }` of the cheapest live quote, or null), `image_url` (the first photo of the bale asked about, else of the cheapest quote's bale, or null) and `declined` (wholesalers that declined; the detail has it too).
- **SDK:** `wholesale.requestQuotes`, `myQuoteRequests`, `quoteRequest`, `cancelQuoteRequest`, `acceptQuote`, `quoteRequestsForStore`, `sendQuote`, `declineQuoteRequest`; `CreateBaleOrderInput.quote_id`.

### Bale cart and checkout

A buyer fills a bale cart, separate from the retail cart, and checks out picked lines: one bale order per line, grouped under one checkout that is paid with one payment.

- **Cart.** `GET /listings/bale-cart` (authenticated) returns `{ groups, line_count, total_minor }`. `groups` is `[{ store_id, store_name, store_slug, lines, subtotal_minor }]` in the order lines were added. A line is `{ id, bale_id, variant_id, title, variant_label, image_url, qty, unit_minor, line_minor, quote_id, weight_kg, min_order, available, buyable, problem }`. `available` is what is left for the caller. A line that cannot be bought stays, with `buyable: false` and `problem` one of `bale_unavailable`, `variant_unavailable`, `own_bale`, `below_minimum`, `not_enough_stock`, `quote_unusable`, and is left out of `subtotal_minor` and `total_minor`.
- **Add.** `POST /listings/bale-cart/items` takes `{ bale_id, variant_id?, qty? }` or `{ quote_id }`. `qty` defaults to the variant's minimum order; `variant_id` may be left out for a bale with one variant on sale. A quote line keeps the quote's unit price and quantity. It returns `{ id, already_in_cart, qty, variant_id? , quote_id? }` (`201`, or `200` when the line was already there). A cart holds 50 lines.
  - Errors: `400 invalid_input`, `bale_unavailable`, `own_bale`, `variant_unavailable`, `variant_required`, `below_minimum` (with `minimum`); `404 quote_not_found`; `409 cart_full`, `not_enough_stock` (with `available`), `quote_expired`, `quote_superseded`, `quote_taken`, `request_closed`.
- **Change.** `PATCH /listings/bale-cart/items/:id` takes `{ qty }` and returns `{ id, qty }`. Errors: `400 invalid_quantity`, `below_minimum`; `404 not_in_cart`; `409 variant_unavailable`, `not_enough_stock`, `quote_quantity_locked`.
- **Remove.** `DELETE /listings/bale-cart/items/:id` returns `{ ok: true }`.
- **Checkout.** `POST /listings/bale-checkouts` takes `{ idempotency_key, lines }`: `idempotency_key` is 8 to 128 characters, `lines` holds 1 to 10 of `{ cart_item_id, fulfillment, delivery_quote_id?, address_id? }`. A `courier` line needs a delivery quote for its bale, variant and quantity (`POST /logistics/bale-quotes`) and a saved address of the caller; a `pickup` line sends neither.
  - It returns `{ checkout, order_ids }` (`201`; `200` for a repeat of the same key and lines). The checkout and all its orders are written together, or none are; a delivery quote that is refused gives back those already taken.
  - Each order is an ordinary bale order: its own 30-minute hold, delivery, escrow, fees and parcel. `checkout.due_at` is the earliest hold. The cart lines stay in the cart until the checkout is paid.
  - The business buyer rule applies to the whole checkout: `BALE_BUYER_PROFILE_FROM_KES` or more of bales needs the business buyer profile. A caller has one open checkout at a time. Two quotes of one request cannot be ordered together.
  - A refusal about one line names it in `cart_item_id`.
  - Errors: `400 invalid_input`, `invalid_selection`, `delivery_required`, `delivery_not_allowed`, `own_bale`, `fulfilment_not_offered`; `404 address_not_found`, `quote_not_found`; `409 bale_checkout_unavailable`, `checkout_payment_in_progress` (with `checkout_id`), `idempotency_conflict`, `bale_unavailable`, `variant_unavailable`, `below_minimum`, `not_enough_stock` (with `lines`), `quote_expired`, `quote_superseded`, `quote_taken`, `request_closed`, `quotes_same_request`, `buyer_profile_required` (with `from_minor`), `bale_quote_claimed`, `bale_quote_expired`; `422 bale_quote_invalid`, `quote_mismatch`; `503 delivery_unavailable`.
- **Read and cancel.** `GET /listings/bale-checkouts/:id` returns `{ checkout }` for the buyer (`404 not_found` otherwise). `POST /listings/bale-checkouts/:id/cancel` cancels a checkout with no payment in flight, returns `{ checkout }`, and is harmless to repeat. Errors: `404 not_found`; `409 checkout_payment_in_progress`, `checkout_not_cancellable`.
- **Checkout shape.** `{ id, invoice_number, status, market_code, items_total, delivery_total, bpf_total, total, due_at, created_at, orders }`. Amounts are `{ currency, minor_units }`. `status` is `awaiting_payment`, `paid`, `expired` or `cancelled`. Each order is `{ order_id, store_id, store_name, bale_id, title, variant_id, qty, fulfillment, status, items_total, delivery_fee, bpf, total }`; the orders' totals add up to the checkout's. An unpaid checkout ends at `due_at`: its unpaid orders are cancelled.
- **Pay.** Create a payment session with `source: { type: 'checkout', id }` for the checkout, as for any checkout. A bale order that is in a checkout cannot be paid alone (`409 pay_via_checkout`).
- **Orders.** `BaleOrder.checkout_id` is the checkout an order was placed in, or null.
- **SDK:** `wholesale.baleCart`, `addToBaleCart`, `changeBaleCartQuantity`, `removeFromBaleCart`, `createBaleCheckout`, `baleCheckout`, `cancelBaleCheckout`; `BaleOrder.checkout_id`.

### Finding bales

- **Placements.** `GET /listings/wholesale/placements` returns `{ home_entry, nav_entry, search_bulk, search_category, home_intent, seller_restock }` booleans (public). `home_entry` is the "Buy in bulk" entry on Home. `nav_entry` is the Bales menu entry and the bale cart icon. An operator can switch each one off.
- **Search.** `GET /search` adds `wholesale` when the query has bulk words: `bale`, `bales`, `gunia`, `magunia`, `jumla`, `wholesale`, `bulk`, `robota`, or a weight such as `45kg`.
  - `wholesale` is `{ reason: 'bulk_words', category_ids, data }`. `data` holds up to 8 bales: `{ id, title, category_id, price_minor, moq, weight_kg, price_per_kg, image_url, landed, store: { name, verified } }`.
  - `landed` is the delivered price per kg (`BaleLandedPrice | null`, see the bale page) of the card's cheapest variant on sale, the one `price_per_kg` is taken from. It is null for a signed-out caller, with no default saved address or an unknown county, for a pickup-only bale, when no carrier serves the lane, and when the estimate is unavailable. Search never fails because of it. Where the caller's county is known, the bales are ordered by `landed.per_kg_minor` (cheapest first, no `landed` last), then newest first.
  - The bales are on the bale categories that restock what the query names, or any category when it names none. With bulk words, `cream` or `grade a` filters them by grade, and a weight keeps those within 5% of it.
  - The pieces are searched with the other words. A query of bulk words alone answers no pieces.
  - `wholesale` is null for other queries, after the first page, or when `search_bulk` is off.
- **Category strip.** `GET /search` adds `wholesale_strip` to a query with no bulk words that is understood as a retail category (`understood.category`), such as `ladies tops` or `men's jeans`.
  - `wholesale_strip` is `{ category_id, bales, placement: 'search_category' }`. `bales` holds up to 8 cards of the same shape as `wholesale.data`, on the bale categories that restock the category. Each card has `landed` as on `wholesale.data`. They are ranked by fit to the category, then, where the caller's county is known, by `landed.per_kg_minor` (cheapest first, no `landed` last), then wholesaler trust, newest first, and bales with nothing on sale last.
  - It is null for other queries, queries with bulk words, after the first page, when no bale is live on those categories, or when `search_category` is off. It is never part of `data`.
- **For you.** `GET /listings/wholesale/for-you` (authenticated) returns `{ show, reasons, bales }`.
  - `show` is false, with empty `reasons` and `bales`, when the caller shows no resale intent, no bale is live, or `home_intent` is off.
  - `reasons` lists why it is shown, strongest first: `business_buyer`, `bale_orders`, `seller`, `similar_purchases`, `follows_wholesaler`. They are for the caller only.
  - `bales` holds up to 8 cards of the same shape as `wholesale.data`, each with `landed` (`BaleLandedPrice | null`, see the bale page). Where the caller's county is known they are ranked by fit, then by `landed.per_kg_minor` (cheapest first, no `landed` last), then wholesaler trust, newest first, and bales with nothing on sale last. Elsewhere: fit, trust, newest first, nothing on sale last.
  - Errors: `401 unauthorized` when not signed in.
- **Business buyers.** `GET /listings/wholesale/buyer-profile` returns `{ profile }`, null when none. `PUT` takes `{ business_name, county?, sells_at? }`.
  - The profile is not a seller account.
  - A bale order of KES 100,000 or more needs one: `409 buyer_profile_required` with `from_minor`.
- **Restock.** `GET /listings/stores/:storeId/restock` (`store:listings.read`) returns `{ enabled, reason, categories, data }`.
  - `data` holds up to 24 bale summaries with `image_url`, `store`, `landed`, `fit` (`{ category_id, category_name, sold, median_days }` or null: how the shop's own pieces in the matching category sold) and `place` (`Gikomba, Nairobi`, or null), on the bale categories that restock what the shop sells. Sold pieces count most. Within a category, where the caller's county is known, the cheapest `landed.per_kg_minor` comes first.
  - `reason` is `what_you_sell`, or `new_shop` for a shop with no pieces yet, which gets the newest bales.
  - `enabled` is false, with an empty list, when `seller_restock` is off.
- **SDK:** `wholesale.placements`, `forYou`, `buyerProfile`, `saveBuyerProfile`, `restock`; `SearchResponse.wholesale`, `SearchResponse.wholesale_strip`; `SearchWholesaleHit.landed`; `WholesaleForYou`; `BALE_BUYER_PROFILE_FROM_KES`.

---

### `GET /listings/:id/similar` — Get similar listings

**Auth:** Public  
**Query:** `mode?` (`global` | `store`)  
**Response:** `{ data: SimilarListing[] }`

---

## Onboarding Module (`/listings/onboarding`)

```typescript
onboarding.get(options?)
onboarding.saveDraft(kind, step, data, options?)
onboarding.discardDraft(kind, options?)
onboarding.checkSlug(name, options?)
onboarding.checkPayoutName(options?)
onboarding.openRetailShop(input, { idempotencyKey, ...options })
onboarding.saveWholesale(input, options?)
onboarding.submitWholesale(options?)
```

**Auth:** Protected. Errors use the `{ error, message }` shape.

### `GET /listings/onboarding` - Onboarding state

```typescript
type OnboardingState = {
  kind: 'none' | 'retail' | 'wholesale'
  draft: { kind: 'retail' | 'wholesale'; step: string; data: Record<string, unknown>; updated_at: string } | null
  checklist: Array<{
    id: 'phone' | 'payout' | 'identity' | 'first_listing' | 'business'
    status: 'done' | 'todo' | 'waiting'   // waiting = submitted and being checked
    required: boolean                      // business is the only optional item
  }>                                       // [] when kind is 'none'
  identity: { tier: 0 | 1 | 2; required_tier: 0 | 1 | 2; latest: IdentityCheck | null; name_check: NameCheck }
  payout_waiting: { amount_minor: number; currency: 'KES' } | null
  wholesale?: WholesaleApplication | null  // when kind is 'wholesale' or a wholesale draft exists
  payout_destination?: { method: string; method_name: string; label: string; state: 'active' | 'cooling_off' } | null   // the shop's default payout destination, masked; null before one is added
  account?: { display_name: string | null; county: string | null; legal_name?: string | null }   // county is a display name, e.g. "Kisumu"
  shop?: { kind: 'retail' | 'wholesale'; name: string; listing_count: number } | null  // the shop the caller owns; count is active listings (retail) or active bales (wholesale)
}

type NameCheck = {
  status: 'none' | 'matched' | 'mismatch' | 'no_source'   // none: not tried yet. no_source: no lookup could answer
  source: 'airtel_kyc' | 'safaricom_b2c' | 'safaricom_lookup' | null
  first_payout_cap_minor: number | null      // set while a Safaricom seller may still receive one small first payout
  manual_review_needed: boolean            // true after a mismatch or no source: upload an ID photo for a manual check
}

type WholesaleApplication = {
  store_id: string | null
  review_status: 'draft' | 'pending' | 'approved' | 'rejected'
  review_note: string | null               // the reviewer's reason when rejected
  review_part_notes?: Partial<Record<'business' | 'store' | 'depot' | 'proof' | 'agreement', { note: string; saved_again: boolean }>> | null  // one note per flagged part; null when none
  submitted_at: string | null
  business: { type: 'individual' | 'registered'; name: string; kra_pin: string | null; registration_number: string | null; owner_role: string | null; owner_legal_name: string | null } | null
  sections: Record<'business' | 'identity' | 'store' | 'depot' | 'proof' | 'agreement', { done: boolean; missing: string[] }>
}
```

### Drafts and the shop link

| Route | Body | Answer |
|---|---|---|
| `PUT /listings/onboarding/draft` | `{ kind, step, data }`, at most 16 KB. `data` holds only the step's fields, never an ID number | `200 { updated_at }` |
| `DELETE /listings/onboarding/draft?kind=` | none | `204`. `discardDraft` resolves with nothing |
| `GET /listings/onboarding/slug?name=` | none | `200 { slug, available, suggestions: string[] }`. Two suggestions when the slug is taken |

### `GET /listings/onboarding/stores/:storeId/checklist` - A shop's setup progress, for its team

`sdk.onboarding.getStoreChecklist(storeId)` returns `{ store_id, kind: 'retail' | 'wholesale', checklist: ChecklistItem[] }`: the owning account's checklist, statuses only, for a member of the shop's team (the read-only view on Home). Any active member, any role, may read it. A step behind a permission the member's role lacks is left out: `payout` needs `store:earnings.read` and `identity` needs `store:store.close`. `GET /listings/onboarding` is unchanged and still answers about the caller's own account.

**Errors:** `401`, `404 not_found` for anyone who is not an active member of the shop, a removed member, an unknown shop and a closed retail shop.

### `GET /listings/onboarding/stores/:storeId/held-orders` - The orders behind a shop's waiting money

`sdk.onboarding.getHeldOrders(storeId, { limit?, cursor? })` returns `{ store_id, kind, orders: HeldOrder[], next_cursor }`: the orders whose payout is still pending, newest first, 1 to 50 per page (default 20). Each order is `{ order_id, kind, title, photo_url, buyer_first_name, delivered_at, amount_minor, currency }`; `amount_minor` is in minor units. Needs an active member whose role grants `store:earnings.read`: `404` for a non-member or unknown shop, `403` `store_forbidden` without the permission, `400` for a bad `limit` or `cursor`.

### `POST /listings/onboarding/payout-name-check` - Name match, tier 1

No body. Checks the caller's default payout number against the legal name. The registered name is never returned. Safe to call again.

```typescript
onboarding.checkPayoutName(options?): Promise<{
  status: 'matched' | 'mismatch' | 'waiting_first_payout' | 'no_source' | 'no_destination' | 'no_legal_name'
  identity_tier: 0 | 1 | 2
}>
```

| `status` | Meaning |
|---|---|
| `matched` | Tier 1 reached |
| `mismatch` | Manual review needed |
| `waiting_first_payout` | A Safaricom number has no lookup. The first small payout returns the name, up to `name_check.first_payout_cap_minor` |
| `no_source` | No lookup could answer. Manual review needed |
| `no_destination` | The caller has no default payout destination |
| `no_legal_name` | The caller has no legal name saved |

### `POST /listings/onboarding/retail` - Open a retail shop

**Headers:** `Idempotency-Key: <uuid>`. `openRetailShop` sends it from `options.idempotencyKey`.
**Body:**
```json
{
  "legal_name": "Wanjiru Kamau",
  "phone": "+254712345678",
  "county": "Nairobi",
  "shop": { "name": "Mama Wanjiku", "slug": "mama-wanjiku", "category": "womens-clothing", "tagline": null, "logo_url": null, "banner_url": null },
  "agreements": { "seller_terms": "2026-12" }
}
```
**Response:** `201 { store: { id, slug }, roles: ['buyer', 'seller'], refresh_required: true }`. When `refresh_required` is true, the method refreshes the session so the next calls carry the new role. A retry with the same key returns the first 201.
**Errors:** `409 phone_unverified` (the phone must be the caller's verified phone), `409 slug_taken` with `suggestions`, `409 is_wholesaler`, `409 already_seller`, `400 invalid_input` with field details, `422 market_unresolved` (the owner's market cannot be resolved), `409 market_not_supported`.

### `POST /listings/onboarding/wholesale` - Save the wholesale application

**Body:** any subset of
```typescript
{
  business: { type: 'individual' | 'registered'; name: string; owner_legal_name: string; kra_pin: string; registration_number?: string; owner_role?: string }
  store: { name: string; tagline?: string; description?: string; origins: string[]; logo_url?: string }
  depots: Array<{ id?: string; name: string; region_id: string; area: string; address: string }>
  agreements: { wholesale_terms: string }
}
```
**Response:** `200 WholesaleApplication`. The first call creates the application with `review_status: 'draft'` and adds `refresh_required: true`; the method then refreshes the session. Later calls update it.
`owner_legal_name` is the owner's legal name, not the business's, and is required (2 to 120 characters) whenever `business` is sent.
**Errors:** `409 is_retail_seller`; `400 invalid_input` (the KRA PIN must match `^[AP]\d{9}[A-Z]$`, and the registration number is required when `type` is `registered`).

### `POST /listings/onboarding/wholesale/submit` - Submit the application

**Body:** none
**Response:** `200 WholesaleApplication` with `review_status: 'pending'`. A rejected application is resubmitted the same way.

**Notes per part.** A refused application can carry `review_part_notes`: `{ note, saved_again }` for each of `business`, `store`, `depot`, `proof` and `agreement` the reviewer flagged (`null` when none; `review_note` stays the overall reason). `saved_again` turns true when the seller saves that part with `saveWholesale` (business, store, depots, agreements) or adds or deletes a proof photo. The notes stay after the application is sent again, are replaced by a new refusal, and are cleared on approval. Operators write them with `admin.rejectWholesaleApplication(storeId, { reason?, part_notes? })` (`POST /admin/wholesale/stores/:id/reject`; at least one of `reason` or a non-blank part note, else `400 reason_required`; each part note at most 500 characters).
**Errors:** `422 incomplete`. The `APIError` body carries `sections`.

Proof photos use the private documents upload with `purpose: 'wholesale_verification'` and `subject_id: store_id`; at least 3 count toward `sections.proof`. The `identity` section is done when the owner's check reaches tier 2.

### `GET /listings/wholesale/mine/bales` - The store's own bales

**Auth:** Protected. `store:listings.read` (`wholesale.myBales`).  
**Response:** `{ data: MyBale[], low_stock_threshold }`. Each `MyBale` is a `Bale` with `cover_image_url` (first photo or `null`), `order_count` (paid orders, finished or open; unpaid and cancelled ones are not counted), `open_order_count` (of those, not yet completed) and `low_stock` (on sale, 1 or more available and no more than `low_stock_threshold`), `weight_kg_min` and `weight_kg_max` (the lightest and heaviest variant on sale, in kg; `null` when none is on sale; use them instead of the deprecated `weight_kg`, and `grade_value_id` instead of `grade`), `view_count` (times the bale's page was opened since views were recorded) and `views_7d` (in the last 7 days). `?sort=` orders the list: `newest` (default), `views`, `orders`, `stock` (fewest available first), `price_asc`, `price_desc`; an unknown value is `400 invalid_input`.  
**Errors:** `store_forbidden` (403), `store_required` (400), `not_found` (404)

---

### `GET /listings/wholesale/store`

The store it returns also carries `review_status: 'draft' | 'pending' | 'approved' | 'rejected'` and `review_note: string | null` (`WholesaleStore`).

---

## Identity Module (`/listings/identity`)

```typescript
identity.start(input, options?)
identity.latest(options?)
identity.submitManual(checkId, documentId, options?)
```

**Auth:** Protected

```typescript
type IdentityCheck = {
  id: string
  tier: 1 | 2
  status: 'pending' | 'passed' | 'failed' | 'review' | 'unavailable'
  result_code: 'name_mismatch' | 'not_found' | 'dob_mismatch' | 'liveness_failed' | 'face_mismatch' | 'document_unsupported' | null
  registered_name: string | null
  id_number_last3: string
  document_type: 'national_id' | 'alien_id' | 'passport'
  attempts_left: number
  created_at: string
  decided_at: string | null
}
```

The ID number is never returned.

### `POST /listings/identity/checks` - Start a check

**Body:** `{ tier: 1 | 2, document_type, id_number, full_name, date_of_birth: 'YYYY-MM-DD', consent_version, biometric_consent_version? }`. `biometric_consent_version` is required for tier 2.
**Response:** `201 IdentityCheck`, plus `capture: { provider: 'smile_id', token, partner_id, job_id }` for tier 2 when a capture partner is available.
**Errors:** `409 identity_in_use` when the same ID passed on another account, `409 attempts_exhausted` after two failed checks in 30 days, `400 invalid_input` for the format per document type.

### `GET /listings/identity/checks/latest` - The latest check

**Response:** `200 IdentityCheck`, or `204` when there is none. `latest()` resolves with `null` on `204`.

### `POST /listings/identity/checks/:id/manual` - Send a document for a manual check

**Body:** `{ document_id }`, a private document with `purpose: 'identity_document'` owned by the caller.
**Response:** `200 IdentityCheck` with `status: 'review'`.

### `DELETE /listings/documents/:documentId` - Delete a private document

`sdk.documents.delete(documentId)` deletes a document the signed-in user uploaded and returns `{ ok: true }`. Afterwards `documents.get(id)` answers 404.
**Errors:** `404` when the document is not the caller's (or a second call), `409 document_locked` when a decision rests on it (dispute evidence already attached, an identity document on file while verification is pending or verified or while an identity check is in review or passed, a `wholesale_verification` photo once the application is sent), `503 documents_unavailable` when nothing could be deleted (retry).

---

### `POST /listings/documents` - Upload for an identity check

`sdk.documents.upload({ file, purpose: 'identity_document', subjectId })` accepts an identity check id as `subjectId`, besides a retail store id. The check must be the caller's and `pending`, `review` or `failed`. Send the returned document id to `identity.submitManual`.
**Errors:** `404` when the check is not the caller's, `409 check_closed` once it is `passed` or `unavailable`, `409 too_many_documents` past 5 documents per check.

---

## Stores Module (`/listings/stores`)

### `GET /listings/stores/:slug` — Get store by slug

**Auth:** Public  
**Response:**
```typescript
{
  id: string
  owner_id: string
  name: string
  slug: string
  description: string | null
  logo_url: string | null
  banner_url: string | null
  city: string | null
  subscription_tier: 'free' | 'pro' | 'premium'
  created_at: string
  follower_count?: number
  is_following?: boolean
}
```

---

### `GET /listings/stores/mine` — Get my stores

**Auth:** Protected  
**Response:** `{ data: Store[] }`

---

### `POST /listings/stores` — Create a store

**Auth:** Protected  
**Body:** `{ name, slug, category?, description?, tagline?, city_id? }`  
**Response:** `201 { id: string, slug: string }`

---

### `PUT /listings/stores/:storeId` — Update store

**Auth:** Protected (owner only)  
**Body:** `{ name?, tagline?, description?, category?, logo_url?, banner_url?, city_id? }`  
**Response:** `200 { ok: true }`

---

### `PUT /listings/stores/:storeId/share-card` - Upload a store share card

The 1200 x 630 image shown for a shared store link.

**Auth:** Protected (a member with `store:settings.manage`)  
**Body:** `multipart/form-data`: `file` (PNG or JPEG, exactly 1200 x 630 pixels, at most 600 KB) and `fingerprint` (16 lowercase hex characters: `share_card.current_fingerprint` from `GET /listings/stores/mine`)  
**SDK:** `stores.uploadShareCard(storeId, file, fingerprint)`  
**Response:** `200 StoreShareCard` `{ url, fingerprint }`  
**Errors:** `400` `invalid_fingerprint` | `file_required` | `invalid_share_card` | `invalid_share_card_size`; `401 unauthorized`; `403 store_forbidden`; `404 not_found`; `409 share_card_stale` with `current_fingerprint` (the store changed since the card was drawn: draw it again); `413 share_card_too_large`; `503 image_processing_unavailable`.

`StoreShareCardState` on each shop from `GET /listings/stores/mine`: `{ fingerprint: string | null, current_fingerprint: string, stale: boolean }`. `fingerprint` is the facts the card on file was drawn from (`null`: no card). `stale` is `true` when a card should be drawn from `current_fingerprint` and uploaded.

---

### `POST /listings/stores/:storeId/follow` — Follow a store

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `DELETE /listings/stores/:storeId/follow` — Unfollow a store

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `GET /listings/stores/:storeId/listings` — Get store listings

**Auth:** Public  
**Query:** `page?`  
**Response:** `{ data: Listing[] }`

---

### `GET /listings/stores/:storeId/stats` — Get store statistics

**Auth:** Protected (owner only)  
**Response:** `{ listings: number, orders: number, revenue: number, followers: number }`

---

### `GET /listings/stores/:storeId/settings` — Get store settings

**Auth:** Protected (owner only)  
**Response:** Full `StoreSettings` object (shipping, payout, returns, verification, operating hours)

---

### `PUT /listings/stores/:storeId/settings` — Update store settings

**Auth:** Protected (owner only)  
**Body:** Partial of StoreSettings fields. `payout_method`, `payout_mpesa_number`, `payout_bank_name` and `payout_account_number` are ignored: use payout destinations.  
**Response:** `200 { ok: true }`

---

### Payout destinations: `/listings/stores/:storeId/payout-destinations`

Where the shop is paid. Every response carries masked labels only.

- `GET` (`stores.getPayoutDestinations`): owner, or a member who may read earnings. Returns `PayoutDestinations`: `{ market_code, methods: [{ id, name, enabled }], banks: [{ id, name }], destinations, default_destination_id, pending_default, can_manage }`.
- `POST` (`stores.addPayoutDestination`): owner. Body `AddPayoutDestinationInput`: `{ method, phone }` (`mpesa_mobile`, `airtel_mobile`, `mpesa_pochi`), `{ method, till_number }`, `{ method, paybill_number, account_number }` or `{ method, bank_id, account_number }`, plus `make_default?`. `201 PayoutDestinationsState`.
- `POST /:destinationId/default` (`stores.setDefaultPayoutDestination`), `DELETE /:destinationId/default` (`stores.cancelPendingDefault`), `DELETE /:destinationId` (`stores.removePayoutDestination`): owner. `200 PayoutDestinationsState`.

Rules: the shop's first destination applies at once; every later one, and every change of default, 48 hours later (`state: 'cooling_off'`, `pending_default`). Changes need a second factor used in the last 10 minutes; otherwise `403 step_up_required` (`stepUpRequired(error)`). Other errors: `400` `invalid_phone` | `invalid_till` | `invalid_paybill` | `invalid_account` | `unknown_bank` | `method_not_offered` with `field`; `403 store_forbidden`; `404 not_found`; `409` `method_unavailable` | `destination_exists` | `too_many_destinations` | `no_pending_default` | `default_destination` (the current default cannot be removed; make another the default first).

---

### Shop teams: `/listings/stores/:storeId/...`, `/listings/store-invitations`

A shop has members, each with one role. Roles: `owner`, `manager`, `fulfilment`, `stock`, `support`, `finance`; each grants a fixed set of `StorePermission`s. Every shop route answers `403 store_forbidden` when the caller's role lacks the permission. Changing the team needs a second factor used in the last 10 minutes (`403 step_up_required`).

- `GET /listings/stores/mine` (`stores.getMyStores`): every open shop the caller works in, owned or joined, each `Store & StoreMembershipFields`: `my_role`, `my_permissions`, `is_owner`, `listing_count`, `share_card` (`StoreShareCardState`).
- `GET /members` (`stores.getMembers`), `store:members.manage`: `StoreMembers` `{ data: [{ id, name, role, joined_at, is_you, can_manage }], assignable_roles }`.
- `PATCH /members/:memberId` `{ role }` (`stores.changeMemberRole`) and `DELETE /members/:memberId` (`stores.removeMember`): the owner manages every role; a manager, the roles below manager. Errors: `403 role_not_allowed`, `404 member_not_found`.
- `POST /leave` (`stores.leave`): leave the team. `409 owner_cannot_leave`.
- `POST /invitations` `{ address, role }` (`stores.invite`): `address` is an email address or a Kenyan phone number. `202 InviteToStoreResult` `{ message, invitation }`, the same whether or not an account uses the address. An invitation lasts 7 days. Errors: `400 invalid_address`, `403 role_not_allowed`, `409 too_many_invitations` (20 open).
- `GET /invitations` (`stores.getInvitations`) and `DELETE /invitations/:id` (`stores.revokeInvitation`): open invitations, with masked addresses. `404 invitation_not_found`.
- `GET /listings/store-invitations` (`stores.getReceivedInvitations`): `ReceivedStoreInvitation[]`, with the shop, the role and its permissions.
- `POST /listings/store-invitations/:id/accept` (`stores.acceptInvitation`) and `.../decline` (`stores.declineInvitation`). Accepting needs a verified phone number (`409 phone_not_verified`); the manager role also needs a recent second factor. Other errors: `409 membership_limit` (10 teams), `409 already_member`, `404 invitation_not_found`.
- `GET /audit` (`stores.getAuditLog`; `wholesale.getAuditLog` for a wholesale store), `store:audit.read`: `StoreAuditPage`, newest first. Page with `cursor` (the `next_cursor` of the page before, null on the last) and `limit` (1 to 50, default 50); `page` still works. Filter with `actor_id` (a member) and `action` (a kind of change, or several joined by commas). `400 invalid_cursor` for a cursor the log did not give out. A cursor holds its place, so an entry written between two requests moves no page.
- `GET /audit/actions` (`stores.getAuditActions`, `wholesale.getAuditActions`), `store:audit.read`: `{ data: [{ action, label }] }`, the kinds of change that exist in this shop's log, for the filter list.
- `GET /recent-categories?limit=` (`stores.getRecentCategories`), `store:listings.manage`: `{ data: RecentCategory[] }`, the categories the shop listed in most recently (any status but removed; a retired category is left out), newest use first, 1 to 20 (default 6). Each has `category_id`, `name`, `slug`, `path`, `image_url`, `breadcrumbs`, `last_used_at`, `listing_count`. Nothing is stored for it: it is read from the shop's own pieces.

### Shop limit: `/listings/store-limit-request`

- `GET` (`stores.getStoreLimit`): `StoreLimitState` `{ limit, open_shops, at_limit, request }`.
- `POST` `{ requested_limit, reason }` (`stores.requestStoreLimit`): only at the limit, with a reason of at least 30 characters, one pending request at a time. `201 StoreLimitState`. Errors: `400 invalid_input`, `403 not_a_retail_seller`, `409 not_at_limit` | `request_pending`.
- Operators, category attributes:
  - `GET /admin/attributes` (`admin.getAttributeCatalogue`, `admin:read`) returns `AdminAttributeCatalogue`.
  - `GET /admin/attributes/:id/typed` (`admin.getTypedAttributeValues`) returns the 50 most typed values that match nothing.
  - These need `categories:manage`:
    - `POST /admin/attributes` (`admin.createAttribute`; `409 attribute_exists`).
    - `POST /admin/attributes/:id/values` (`admin.addAttributeValue`; `400 not_a_list`, `invalid_slug`, `parent_required`, `invalid_parent`; `409 value_exists`). It files every typed value matching the label or aliases under the new value and returns `filed`.
    - `PATCH /admin/attribute-values/:id` (`admin.updateAttributeValue`).
    - `PUT` and `DELETE /admin/categories/:id/attributes/:attributeId` (`admin.setCategoryAttribute`, `admin.removeCategoryAttribute`).
    - `POST /admin/size-systems/:id/sizes` (`admin.addSize`; `409 size_exists`).
- Operators, category tree: `GET /admin/categories` (`admin.getCategoryTree`, `admin:read`) returns `{ data: CategoryTreeNode[] }` with retired categories included. Changes need `categories:manage` and return `AdminCategory`: `POST /admin/categories` (`admin.createCategory`, `CreateCategoryInput`; `400 invalid_slug`, `400 too_deep`, `404 not_found` parent, `409 slug_taken`, `409 parent_retired`), `PATCH /admin/categories/:id` (`admin.updateCategory`, `UpdateCategoryInput`; `image_url` must be under `https://cdn.mitumba.stanl.ink/app-assets/images/category-images/`, `null` removes it), `POST /admin/categories/:id/move` (`admin.moveCategory`, `MoveCategoryInput`; moves the whole branch; `400 cannot_move_section`, `400 move_into_own_branch`, `400 too_deep`, `409 parent_retired`), `POST /admin/categories/:id/retire` and `/restore` (`admin.retireCategory`, `admin.restoreCategory`; the whole branch; `400 cannot_retire_section`, `409 parent_retired` on restore under a retired parent). Ids never change; a slug may.
- Identity checks (all need `sellers:verify`; every decision is audited; the ID number is never returned, only `id_number_last3`):
  - `GET /admin/identity-checks?status=` (`admin.listIdentityChecks({ status? })`) returns `{ data: AdminIdentityCheck[] }`, at most 200. `status` is `pending`, `passed`, `failed`, `review` (the default), `unavailable` or `decided` (passed and failed). Oldest first, except `decided`: newest decision first. `400 invalid_status`. Read a check's `manual_document_id` with `admin.getDocument`.
  - `POST /admin/identity-checks/:id/approve` (`admin.approveIdentityCheck(id, { registered_name, over_18 })`) returns `{ ok: true, status: 'passed' }` and raises the seller's tier. `400 invalid_input`, `404 not_found`, `409 check_decided`, `409 under_18` (`over_18: false`), `409 identity_in_use` (the ID passed on another account).
  - `POST /admin/identity-checks/:id/reject` (`admin.rejectIdentityCheck(id, { result_code, reason })`) returns `{ ok: true, status: 'failed' }`. `result_code` is `name_mismatch`, `not_found`, `dob_mismatch`, `liveness_failed`, `face_mismatch` or `document_unsupported`. `400 invalid_input`, `404 not_found`, `409 check_decided`.
- Operators: `GET /admin/shop-limit-requests?status=&page=` (`admin.listShopLimitRequests`, `admin:read`) returns `AdminShopLimitRequestsPage`. `POST /admin/shop-limit-requests/:id/decide` (`admin.decideShopLimitRequest`, `sellers:verify`) takes `DecideShopLimitInput`: approve with `approved_limit` (at most 50), or reject with a `note` of at least 10 characters. `404 not_found` when the request is not pending. `GET /admin/stores/:storeId/team?page=` (`admin.getShopTeam`, `admin:read`) returns `AdminShopTeam`: the shop's active members and a page of its audit log (50, newest first, with each entry's `detail`), closed shops included. `404 not_found` for no such shop.

---

### Shop earnings: `/orders/stores/:storeId/...`

Owner, or a member who may read earnings (`403 forbidden` for other members, `404 not_found` otherwise). Amounts are minor units of `currency`.

- `GET /earnings` (`stores.getEarnings`): `ShopEarnings` `{ store_id, balances: [{ currency, totals: { <PayoutState>: { amount_minor, count } }, includes_estimates }], frozen_until }`.
- `GET /earnings/entries?state=&page=` (`stores.getEarningsEntries`): `ShopPayoutEntriesPage`, newest first, 20 per page. Each `ShopPayoutEntry` has `id` (null before a payout exists), `order_id`, `invoice_number`, `state`, `amount_minor`, `currency`, `estimated`, `created_at`, `sent_at`, `destination`.
- `GET /payouts/:payoutId` (`stores.getPayout`): `ShopPayout`, an entry with its settlement `lines`.

`PayoutState`: `in_escrow`, `on_hold`, `awaiting_approval`, `approved`, `sending`, `sent`, `failed`, `test`.

---

### `GET /listings/stores/:storeId/analytics` — Get store analytics

**Auth:** Protected (owner only)  
**Query:** `period?` (`daily` | `weekly` | `monthly`)  
**Response:**
```typescript
{
  revenue: Array<{ date, revenue, orders }>
  orders_breakdown: Array<{ date, completed, pending, cancelled }>
  traffic_sources: Array<{ source, count }>
  top_listings: Array<{ listing_id, title, views, revenue }>
  geography: Array<{ city, orders }>
  sti_trend: Array<{ date, score }>
  totals: { views, orders, revenue, followers }
}
```

---

### `GET /listings/wholesale/analytics` — Get wholesale (bale-seller) analytics

**Auth:** Protected (bale_seller only; store resolved from the session, no id in the path)  
**Query:** `period?` (`daily` | `weekly` | `monthly`)  
**Response:**
```typescript
{
  revenue: Array<{ date, revenue, orders }>
  orders_breakdown: Array<{ date, completed, pending, cancelled }>
  top_bales: Array<{ bale_id, title, orders, revenue }>
  totals: { bales, orders, revenue }
}
```
**SDK:** `sdk.wholesale.getAnalytics(period?)`

---

## Reviews Module (`/listings/stores/:storeId/reviews`)

### `GET /listings/stores/:storeId/reviews` — List store reviews

**Auth:** Public  
**Query:** `page?`  
**Response:** `{ data: Review[], total: number, avg_rating: number, page: number }`

```typescript
interface Review {
  id: string
  store_id: string
  buyer_id: string
  order_id: string | null
  rating: number
  comment: string | null
  author_name: string | null
  created_at: string
  reply?: ReviewReply | null   // the shop's public reply, shown as the shop's name
}

interface ReviewReply {
  id: string
  body: string
  store_name?: string
  created_at: string
  updated_at: string
  editable_until: string       // 24 hours after it was first written
}
```

---

### `POST /listings/stores/:storeId/reviews` — Create a review

**Auth:** Protected  
**Body:** `{ rating: number, comment?: string, order_id?: string }`  
**Response:** `201 { id: string }`

---

### `PUT /listings/stores/:storeId/reviews/:reviewId/reply` - The shop's reply

**Auth:** Protected. `store:reviews.reply` (`reviews.reply`).  
**Body:** `{ body }`, 1 to 1000 characters.  
**Response:** `201 ReviewReply` when written, `200 ReviewReply` when edited. One reply per review, editable for 24 hours after it is first written.  
**Errors:** `invalid_input` (400), `store_forbidden` (403), `not_found` (404), `reply_locked` (409)

Operators: `POST /admin/reviews/:id/reply/remove` `{ reason }` (`admin.removeReviewReply`) and `POST /admin/reviews/:id/reply/reinstate` (`admin.reinstateReviewReply`), both `listings:moderate`.

---

## Wishlists Module (`/listings/wishlists`)

### `GET /listings/wishlists` — List saved listings

**Auth:** Protected  
**Response:** `{ data: WishlistListing[] }`

---

### `POST /listings/wishlists/:listingId` — Save a listing

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `DELETE /listings/wishlists/:listingId` — Remove from wishlist

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

## Markets Module (`/markets`)

### `GET /markets` — List the platform's markets

The countries Mitumba operates in or plans to. Read it at runtime; do not hardcode a country, currency, calling code or region name.

**Auth:** Public  
**Cache:** Safe to cache for a few minutes (`Cache-Control: public, max-age=300`)  
**Response:** `MarketsResponse`

```typescript
interface MarketsResponse {
  version: 1
  markets: Market[]
  updated_at: string // ISO 8601
}

interface Market {
  code: string // UPPERCASE ISO 3166-1 alpha-2, e.g. "KE"
  slug: string // lowercase URL form, e.g. "ke"
  name: string
  status: 'active' | 'coming_soon' // only "active" markets can transact
  currency: { code: string; minor_unit: number; symbol: string; locale: string }
  locale: { default: string; timezone: string } // e.g. "en-KE", "Africa/Nairobi"
  phone: { calling_code: string; national_length: number[]; example: string }
  regions: { label: string; plural: string } // e.g. County / Counties
  payments: { method_types: string[] } // buyer-visible rails, never a provider name
  fulfilment_methods: string[]
  business_tax_id?: { label: string; example: string; pattern: string } // e.g. "KRA PIN"; pattern is a regex source matched after trim + upper-case
  identity_documents?: { id: 'national_id' | 'alien_id' | 'passport'; label: string }[] // accepted identity documents
  agreement_versions?: { seller_terms: string; wholesale_terms: string; privacy: string; biometric_consent: string } // current version of each agreement a person accepts, in display order; id is the document_type of an identity check
}
```

Amounts across the API are whole major units (1850 is KES 1,850). Use the helpers exported from the package root with a `Market`: `formatMoney`, `formatAmount`, `formatMoneyCompact`, `normalizePhone`, `isValidPhone`, `formatPhone`, `maskPhone`, `findMarket`, `activeMarkets`.

### `GET /markets/:code/regions` — List a market's regions

The first-level administrative regions of one market, e.g. Kenya's 47 counties. Use it for every county or region picker and send the returned `name` back to the API (profile and onboarding `county`): it is the canonical spelling the platform stores, e.g. `"Trans-Nzoia"`.

**SDK:** `sdk.markets.regions(code)` — the code is trimmed and uppercased before sending  
**Auth:** Public  
**Cache:** Safe to cache for a few minutes (`Cache-Control: public, max-age=300`)  
**Response:** `MarketRegionsResponse`  
**Errors:** `404 { "error": "market_not_found" }` for a code that is not in the registry. A known market with no regions yet returns an empty `regions` list.

```typescript
interface MarketRegionsResponse {
  version: 1
  market_code: string // UPPERCASE ISO 3166-1 alpha-2, e.g. "KE"
  label: string // e.g. "County"
  plural: string // e.g. "Counties"
  regions: MarketRegion[] // display (alphabetical) order
  updated_at: string // ISO 8601
}

interface MarketRegion {
  id: string // stable lowercase slug, e.g. "trans-nzoia"
  name: string // canonical name, e.g. "Trans-Nzoia"
}
```

Helpers from the package root: `findRegion(regions, name)` matches the canonical name after trimming (otherwise exact, so nothing is guessed) and `regionById(regions, id)` matches the slug.

### `GET /markets/:code/fees` — What a seller is charged in a market

The seller commission (retail and bale) and VAT of one market, in basis points and minor units, so a terms screen states the fee without a constant of its own. Format the amounts with the market's currency.

**SDK:** `sdk.markets.fees(code)` — the code is trimmed and uppercased before sending  
**Auth:** Public  
**Cache:** Safe to cache for a few minutes (`Cache-Control: public, max-age=300`)  
**Response:** `MarketFeesResponse`  
**Errors:** `404 { "error": "market_not_found" }` for a market without a fee configuration.

```typescript
interface MarketFeesResponse {
  version: 1
  market_code: string // UPPERCASE ISO 3166-1 alpha-2, e.g. "KE"
  currency: string // ISO 4217; every amount is in this currency's minor units
  retail: { commission: MarketCommissionSchedule }
  bale: { commission: MarketCommissionSchedule }
  vat: { enabled: boolean; rate_bps: number } // false until Mitumba is registered in the market
  updated_at: string // ISO 8601
}

interface MarketCommissionSchedule {
  rate_bps: number // 230 = 2.3% of the items' amount
  fixed_minor: number // 1500 = KES 15
  fixed_max_rate_bps: number | null // the fixed part is at most this share of the items, when set
  cap_minor: number | null // the whole commission never exceeds this, when set
}
```

---

## Cart Module (`/listings/cart`)

### `GET /listings/cart` — List cart items

**Auth:** Protected  
**Response:** `{ data: CartItem[] }`

```typescript
interface CartItem {
  id: string
  listing_id: string
  store_id: string
  store_name: string
  title: string
  price: number
  condition: string
  image_keys: string | null
  added_at: string
}
```

---

### `POST /listings/cart/:listingId` — Add to cart

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `DELETE /listings/cart/:listingId` — Remove from cart

**Auth:** Protected  
**Response:** `200 { ok: true }`

---

### `POST /orders/checkout` — Create a checkout

**Auth:** Protected  
**SDK:** `sdk.checkouts.create(input)` (`sdk.cart.checkout()` is deprecated: it sends no body)  
**Body:** `CreateCheckoutInput`  
**Response:** `201` created, `200` a retry of the same request: `{ checkout: Checkout, order_ids: string[], count: number }`

```typescript
interface CreateCheckoutInput {
  address_id: string
  idempotency_key: string // 8 to 128 chars; a retry with the same key returns the same checkout
  deliveries: Array<{ store_id: string; quote_id: string }> // exactly one per shop being ordered from
  listing_ids?: string[] // the cart lines to order (1 to 200); the rest stay in the cart. Omitted: the whole cart
}

interface Checkout {
  id: string
  invoice_number: string
  status: 'awaiting_payment' | 'paid' | 'expired' | 'cancelled'
  market_code: string
  items_total: CheckoutMoney
  delivery_total: CheckoutMoney
  bpf_total: CheckoutMoney // buyer protection fee (BPF) across every shop; zero when none
  total: CheckoutMoney     // items + delivery + BPF
  due_at: string
  created_at: string
  orders: Array<{
    order_id: string
    store_id: string
    items_total: CheckoutMoney
    delivery_fee: CheckoutMoney
    bpf: CheckoutMoney
    total: CheckoutMoney // items + delivery + BPF for this shop
  }>
}

interface CheckoutMoney { currency: string; minor_units: number }
```

**Errors:** `{ error, ...details }`. Read them with `checkoutRefusal(error)`.

| Status | `error` | Details |
|---|---|---|
| 400 | `invalid_input`, `empty_cart`, `cannot_buy_own`, `invalid_deliveries` | |
| 400 | `invalid_selection` | a `listing_ids` entry is not in the cart |
| 404 | `address_not_found` | |
| 409 | `idempotency_conflict` | |
| 409 | `listing_unavailable` | `listings: Array<{ listing_id, available }>` |
| 409 | `mixed_market_cart`, `market_not_active`, `market_not_supported` | |
| 422 | `market_unresolved` | the market of the cart's city or shops could not be resolved; never defaulted |
| 409 | `checkout_payment_in_progress` | `checkout_id` |
| 409 | `delivery_quote_rejected` | `store_id` (string or null), `reason` |
| 422 | `address_region_invalid` | |
| 422 | `delivery_required` | `store_ids: string[]` |
| 503 | `delivery_quotes_unavailable` | `Retry-After` header |

---

### `GET /orders/checkouts/:id` — Get a checkout

**Auth:** Protected (the checkout's buyer; anyone else gets `404 not_found`)  
**SDK:** `sdk.checkouts.get(checkoutId)`  
**Response:** `200 { checkout: Checkout }`

---

### `POST /orders/checkouts/:id/cancel` — Cancel an unpaid checkout

**Auth:** Protected (the checkout's buyer)  
**SDK:** `sdk.checkouts.cancel(checkoutId)`  
**Response:** `200 { checkout: Checkout }` with `status: 'cancelled'`. The checkout's orders become `cancelled` and its items are no longer held; the buyer's cart keeps them. Cancelling an already cancelled checkout answers the same.  
**Errors:** `checkout_payment_in_progress` (409) while a payment prompt is in flight, `checkout_not_cancellable` (409) once the checkout is paid or expired, `not_found` (404) for a checkout that is not the caller's.

---

## Search Module (`/search`)

### `GET /search` — Full-text search

**Auth:** Public

**Query Parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `q` | string | — | **Required.** Search query (1–100 chars) |
| `city_id` | string | — | Filter by city |
| `category_id` | string | — | Filter by category |
| `min_price` | int | — | Price floor (KES) |
| `max_price` | int | — | Price ceiling (KES) |
| `condition` | enum | — | `new`, `like_new`, `good`, `fair` |
| `sort` | enum | `relevance` | `relevance`, `recency`, `price_asc`, `price_desc`, `sti` |
| `page` | int | `1` | Page number |
| `page_size` | int | `20` | Items per page (max 50) |

**Response:** Paginated search results with relevance ranking. Each result carries `market_code` (the market of its shop) and `market_orderable` (that market is active in the registry; `false` for a market that is unknown or not open: do not offer Add to cart or Buy now).

---

### `GET /search/trending` — Trending search terms

**Auth:** Public  
**Query:** `city_id?`  
**Response:** `{ terms: Array<{ term, count }> }` (top 20)

---

### `GET /search/history` — Get search history

**Auth:** Protected  
**Response:** `{ data: SearchHistoryItem[] }`

```typescript
interface SearchHistoryItem {
  id: string
  query: string
  result_count: number
  first_listing_id: string | null
  first_image: string | null
  created_at: string
}
```

---

### `POST /search/history` — Save search to history

**Auth:** Protected  
**Body:** `{ query: string, result_count: number, first_listing_id?: string }`  
**Response:** `200 { ok: true }`

---

## Orders Module (`/orders`)

### `POST /orders` — Create an order

**Auth:** Protected  
**Body:** `{ listing_id: string }`  
**Response:** `201 { order_id, total, delivery_fee }`  
**Errors:** `not_found` (404), `invalid_input` (400)

---

### `GET /orders/:id` — Get order details

**Auth:** Protected (buyer, seller, or a shop team member whose role reads orders)  
**Response:** Full order with `events: OrderEvent[]` timeline.  
**Errors:** `not_found` (404)

The shop's view (the seller, or a team member) also carries:

| Field | Type | Meaning |
|---|---|---|
| `items` | `OrderItem[]` | Every line: `{ listing_id, title, image_url, quantity, price }`. `price` is the unit price in whole units. |
| `settlement` | `ShopSettlement \| null` | `{ currency, lines: { kind, amount_minor }[], receive_minor, final }`: what the shop receives. `final` is `false` for an estimate, `true` once the payout exists. `null` for a cancelled order. |
| `next_step` | `ShopNextStep` | `{ holder, step, deadline }`: who the order waits on (`shop`, `courier`, `buyer`, `mitumba`, `done`), the one next step, and its deadline or `null`. |
| `payment` | `ShopOrderPayment \| null` | `{ method_type: 'mobile_money' \| 'card' \| null, network, paid_at }`: how the buyer paid; `null` before payment. |
| `commission_rate` | `number \| null` | The commission as a share of the item price, frozen at checkout (`0.08` is 8%); `null` when no fees were charged. |
| `payout_to` | `ShopOrderPayoutTo \| null` | `{ method, method_name, label, state }`: where the shop's payouts go now, masked; `null` when none is set. |
| `pickup_point` | `ShopOrderPickupPoint \| null` | `{ name, address, opening_hours }`: where the shop hands the parcel over; `null` when the order has none. |
| `handed_over_at` | `string \| null` | When the parcel was handed over (counter receipt, else the first in-transit scan); `null` before. |

---

### `POST /orders/:id/cancel` — The shop cancels a paid order

**Auth:** Protected (the seller, or a shop team member whose role may cancel orders)  
**SDK:** `sdk.orders.cancel(id, { reason, note? })`  
**Body:** `{ reason: 'sold_elsewhere' | 'damaged' | 'other', note?: string }` (note: 1–500 characters, shown to the buyer)  
**Response:** `200 { order_id, status: 'cancelled', refund: { id, amount, currency, status }, shop_paused_until }`

A `paid` or `seller_confirmed` order whose parcel is not ready yet. The buyer is refunded in full. `sold_elsewhere` marks the listing sold; `damaged` returns it to draft. `shop_paused_until` is set when this cancellation paused the shop.

**Errors:** `invalid_input` (400), `store_forbidden` (403), `not_found` (404), `order_not_cancellable` (409), `parcel_ready` (409), `not_refundable` (409), `conflict` (409: reload and retry)

---

### `POST /orders/:id/transition` — Transition order status

**Auth:** Protected  
**Body:** `{ status: OrderStatus, note?: string }`  
**Response:** `200 { ok: true, status }`  
**Errors:** `invalid_transition` (400), `not_found` (404)

---

### `GET /orders/history` — Order history

**Auth:** Protected  
**Query:** `role?` (`buyer` | `seller`), `store_id?` (with `role=seller`), `page?`  
**Response:** `{ data: OrderHistoryEntry[], page, page_size }`

Each entry is an `Order` plus:

| Field | Type | Meaning |
|---|---|---|
| `items` | `OrderItemSummary[]` | The order's first four lines, in cart order: `{ listing_id, title, image_url, quantity }`. `title` and `image_url` may be `null`. |
| `item_count` | `number` | Every unit in the order, across all its lines. |
| `checkout_id` | `string \| null` | The checkout the order belongs to, or `null` for an order placed outside a checkout. |
| `invoice_number` | `string \| null` | That checkout's invoice number. |
| `next_step` | `ShopNextStep` | With `role=seller` only: what the order needs next, as on `GET /orders/:id`. |
| `arrives_at`, `paid_out_at`, `refunded_at` | `string \| null` | With `role=seller` only: when the parcel is expected (handover plus the quote's latest transit days; null once delivered or without an estimate), when the payout reached the shop, and when the buyer's refund was sent. ISO 8601; null until it happened. |

With `role=seller`, the list holds only orders that have been paid: an order that is `created` or `payment_pending`, or one cancelled before it was paid, is not listed. With `store_id`, a team member whose role reads orders gets the shop's whole list.

---

### `GET /orders/:id/document` — Order invoice or receipt (PDF)

**Auth:** Protected (the order's buyer)  
**SDK:** `sdk.orders.getDocument(id)` returns `{ kind: 'invoice' | 'receipt', filename, blob }`  
**Response:** `200 application/pdf`. The receipt once the order is paid, the invoice while it awaits payment. Every order of one checkout returns the same document. Headers: `X-Mitumba-Document: invoice | receipt`, `Content-Disposition: inline; filename="..."`, `Cache-Control: private, no-store`.  
**Errors:** `document_not_found` (404): not the caller's order, an order with no checkout, or a checkout that expired or was cancelled.

**What was sent for a seller's-choice line.** `PUT /orders/:id/items/:itemId/sent` `{ note: string | null }` (1 to 120 characters, or null to clear) records what the shop sent, such as "Navy", and answers `{ item_id, sent_note }`. The shop's owner or a member allowed `store:orders.fulfil` may record it, for a line whose variant's first option value is the seller's choice, until the parcel leaves the shop. Errors: `400 invalid_input`, `403 store_forbidden`, `404 not_found`, `409 not_sellers_choice`, `409 order_moved_on`. On `GET /orders/:id` every item carries `sent_note`; the shop's items also carry `id` and `sellers_choice`. **SDK:** `orders.recordSent(orderId, itemId, note)`.

---

## Pay Module (`/pay`)

### `POST /pay/stk` — Initiate M-Pesa STK Push

**Auth:** Protected  
**Body:** `{ order_id, phone }` (format: `+254XXXXXXXXX`)  
**Response:** `201 { payment_id, provider }`  
**Errors:** `invalid_input` (400), `order_not_found` (404), `invalid_order_status` (400)

---

### `POST /pay/paystack/init` — Initiate Paystack payment

**Auth:** Protected  
**Body:** `{ order_id, email }`  
**Response:** `201 { access_code, authorization_url, reference }`

---

### `POST /pay/checkout/initiate` — Initiate provider-neutral checkout

> **Availability:** The route is deployed. Payment initiation can be temporarily paused and return `503 payment_initiation_paused`.

**Auth:** Protected

**SDK:** `pay.initiateCheckout(input, options?)`

The client selects a payment method only. The API selects the provider and returns the continuation action.

**Body:**

```typescript
type CheckoutPaymentMethod =
  | { type: 'mobile_money'; phone: string }
  | { type: 'card' }

interface InitiateCheckoutInput {
  order_id: string
  idempotency_key: string
  method: CheckoutPaymentMethod
}
```

**Response:**

```typescript
type KnownPaymentProvider = 'daraja' | 'intasend' | 'paystack' | 'airtel'
type ProviderId = KnownPaymentProvider | (string & {})

type CheckoutNextAction =
  | { type: 'await_confirmation' }
  | { type: 'redirect'; url: string; expires_at: string | null }

interface InitiateCheckoutResponse {
  version: 1
  order_id: string
  attempt: {
    id: string
    sequence: number
    provider: ProviderId
    status: 'initiated'
  }
  next_action: CheckoutNextAction
}
```

Use only `next_action` to continue checkout: wait for out-of-band confirmation or open the supplied absolute HTTPS redirect URL. Successful initiation does not mean the order is paid; follow it with `pay.getCheckoutStatus(orderId)`.

Repeating the same `idempotency_key` with semantically identical input returns the original result. Reusing a key with different input returns `idempotency_conflict`. `options.signal` cancels the client request only and does not imply server rollback; retry with the same key and input to recover the authoritative result.

**Errors:** `invalid_input` (400), `unauthorized` (401), `not_found` (404), `order_not_payable` (409), `idempotency_conflict` (409), `payment_method_unavailable` (422), `payment_initiation_paused` (503), `payment_provider_unavailable` (503)

---

### `GET /pay/status/:order_id` — Poll legacy payment status (deprecated)

**Auth:** Protected

**SDK:** `pay.getStatus(orderId)` is deprecated but retains this route, declaration, and passthrough behavior for compatibility. Use `pay.getCheckoutStatus(orderId)` for buyer-visible checkout state.

**Legacy SDK declaration:** `{ id, status: 'initiated' | 'funded' | 'failed' | 'refunded' | 'cancelled', total }`

**Runtime behavior:** The unchanged route currently returns a retail order projection. The SDK continues to pass that payload through without transformation in this minor release.

**Errors:** `not_found` (404)

---

### `GET /pay/checkout-status/:order_id` — Get checkout lifecycle

**Auth:** Protected (buyer-owned retail or bale order)

**SDK:** `pay.getCheckoutStatus(orderId, options?)`

**Response:**

```typescript
interface CheckoutStatusResponse {
  version: 1
  order_id: string
  order:
    | { type: 'retail'; status: OrderStatus }
    | { type: 'bale'; status: BaleOrderStatus }
  checkout_status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded'
  terminal: boolean
  retryable: boolean
  amount: {
    currency: 'KES'
    minor_units: number
  }
  latest_attempt: {
    id: string
    sequence: number
    provider: ProviderId
    status: 'initiated' | 'funded' | 'failed' | 'refunded' | 'cancelled'
    terminal: boolean
    created_at: string
    updated_at: string
  } | null
  attempt_count: number
  order_updated_at: string
  status_updated_at: string
  server_time: string
  poll_after_ms: number
}
```

All timestamps are RFC 3339 UTC strings. Monetary values use integer minor units; KES 1,250.00 is `125000`.

Checkout state is derived from the authoritative order lifecycle. A funded attempt remains `pending` until the order reaches `paid` or a later paid state. Failed or cancelled attempts on a still-payable order are nonterminal and retryable; a newer initiated retry returns to nonretryable `pending`. Refunds and order-level cancellations are terminal and not retryable. `latest_attempt.terminal` describes only the attempt, `sequence` is monotonic per order, and `status_updated_at` is the later order/attempt update time. Use `poll_after_ms` to avoid overlapping polls.

**Errors:** `unauthorized` (401), `not_found` (404)

---

## Vazi Module (`/vazi`)

### `GET /vazi/feed` — Browse outfit feed

**Auth:** Public  
**Query:** `limit?` (1–50, default 20), `offset?` (default 0)  
**Response:** `{ outfits: VAZIOutfit[], total, limit, offset }`

Each item may carry `matched_colour` (lower-case `#rrggbb` hex the piece matched the outfit on, or `null`) and `matched_colour_name` (the listing's label for that colour when it has a photo in it, or `null`). With a name, `imageUrl` is that colour's photo; otherwise it is the cover. `GET /vazi/outfits/:id` items carry the same fields beside `image_url`.

---

### `GET /vazi/complete/:listing_id` — Complete an outfit

**Auth:** Public  
**Response:** `{ outfits: [VAZIOutfit] }`  
**Errors:** `not_found` (404)

---

## Messages Module (`/notify`)

### Legacy 1.x compatibility

The partner-based methods remain source- and runtime-compatible until 2.0.0, but are deprecated:

```typescript
messages.list(storeId?, options?)
messages.getThread(partnerId, storeId?, options?)
messages.send(input, options?)
messages.markRead(partnerId, storeId?, options?)
messages.connectTyping(partnerId)
messages.connectInbox()
```

`receiver_id`, `store_id`, `listing_id`, `order_id`, and `from_store` are context hints, not authority. The server derives actor side and recipient and rejects mismatches. Use `connectInboxFresh()` when a legacy socket must hydrate or refresh its access token first.

Legacy declarations match the published 1.x runtime:

```typescript
interface Conversation {
  partner_id: string
  partner_name: string
  store_name?: string | null
  body: string
  created_at: string
  store_id?: string | null
  listing_id?: string | null
  listing_title?: string | null
  unread_count: number
}

interface Message {
  id: string
  sender_id: string
  receiver_id: string
  body: string
  listing_id: string | null
  store_id: string | null
  order_id?: string | null
  from_store?: number
  read_at: string | null
  created_at: string
}
```

### Moderation methods

```typescript
messages.createReport(input, options?)
messages.createBlock(input, options?)
messages.removeBlock(blockId, options?)
```

Reports target a message or conversation and use typed reasons including `off_platform_payment`. Blocks are buyer/store relationship scoped and idempotent. Existing Order support behavior is server policy.

### Messaging v2 hierarchy

Every v2 success response has `{ api_version: 2, data }`. Public methods unwrap `data` after validating the version and top-level resource shape.

```text
MessagingPerspective → ConversationSummary → ThreadCard → ThreadTimelineItem
```

Buyer and store paths are explicit:

```typescript
messages.listMessagingInboxes(options?)
messages.listConversations(params?, options?)
messages.listStoreConversations(storeId, params?, options?)
messages.listStoreThreads(storeId, { filter?, q?, cursor?, limit? }, options?)  // one item per thread of the store, newest first, with tab counts
messages.listBuyerThreads({ filter?, q?, cursor?, limit? }, options?)  // one item per thread of the signed-in buyer, with the shop, newest first, with tab counts
messages.getConversation(perspective, conversationId, options?)
messages.resolveThread(perspective, input, { idempotencyKey, ...options })
messages.listThreads(perspective, conversationId, params?, options?)
messages.getConversationThread(perspective, threadId, options?)
messages.updateThreadStatus(perspective, threadId, status, options?)
messages.updateThreadPreferences(perspective, threadId, preferences, options?)
messages.updateConversationPreferences(perspective, conversationId, preferences, options?)
```

Thread resolution accepts exhaustive General, Listing, and Order inputs. The stable idempotency key is sent as `Idempotency-Key` and must be reused for an exact retry.

### Thread messages and read cursors

```typescript
messages.listThreadMessages(perspective, threadId, params?, options?)
messages.sendThreadMessage(perspective, threadId, input, options?)
messages.advanceThreadReadCursor(perspective, threadId, timelineItemId, options?)
```

The initial message request returns the newest window, with items ordered by ascending server sequence for rendering. `before` requests older history and `after` catches up; they are mutually exclusive. Limits are integers from 1 through 100.

`client_message_id` is caller-owned and becomes the idempotency header. The SDK never replaces it during retry. A timed-out send is recovered by repeating the identical input and ID. Read cursors advance monotonically; equal or older retries return `changed: false`. Unread totals remain server-authoritative.

### Capabilities and private attachments

```typescript
messages.getMessagingCapabilities(options?)
messages.createThreadAttachmentUpload(perspective, threadId, input, options?)
messages.uploadThreadAttachment(authorization, body, options?)
messages.getThreadAttachmentUpload(perspective, threadId, uploadId, options?)
messages.createThreadAttachmentDownload(perspective, threadId, attachmentId, options?)
```

Hide Messaging v2 surfaces unless capabilities report `http.enabled`, and only start managed realtime when `realtime.enabled` is true and a supported `realtime.protocol_versions` value is present. Hide attachment controls unless capabilities report `attachments.enabled`. The full capability response also exposes `api_version`, rollout-state declarations (`dual_write`, `shadow_read`, and `require_thread`), and top-level `protocol_versions`. Upload accepts `Blob`, `ArrayBuffer`, or an `ArrayBufferView` whose exact byte length matches the authorization. Upload/download URLs contain short-lived application tickets, never access/refresh tokens or permanent storage credentials. Do not persist or log tickets.

### Managed realtime

```typescript
const connection = messages.createMessagesRealtimeConnection({
  perspective: { kind: 'buyer' },
  resumeCursor,
})

const off = connection.onEvent(async (event) => {
  // Reconcile validated typed events only.
})
connection.subscribeThread(threadId)
await connection.start()

// Later
connection.setTyping(threadId, true)
off()
connection.close()
```

`connectMessagesRealtime(options)` is the create-and-start convenience method. The managed state machine is `connecting | open | reconnecting | closed | failed`. It obtains a fresh one-use ticket on every reconnect, applies bounded exponential backoff with full jitter, resumes from the last acknowledged cursor, deduplicates stable event IDs, rejects malformed/unsupported frames, and ACKs only after listeners finish. `resync.required` tells the application to rebuild authoritative HTTP state. Close codes for invalid session, removed perspective authorization, and protocol mismatch are terminal.

A custom `webSocketFactory` may be supplied in `MitumbaClientConfig`; otherwise `globalThis.WebSocket` is used. No mandatory runtime dependency is added.

### Legacy link/archive compatibility

```typescript
messages.resolveLegacyLink(input, options?)
messages.listLegacyMessageArchives(params?, options?)
messages.listLegacyMessages(legacyThreadId, params?, options?)
```

Legacy archives are read-only. The resolver returns a canonical conversation/thread, an explicit store choice, an archive ID, or unavailable; it never guesses between stores.

### Messaging errors

Use `isMessagingAPIError(error, code?)` for documented codes. Retry network errors, `temporarily_unavailable`, and rate limits according to policy. Do not retry `session_expired`, removed perspective authorization, protocol mismatch, or an idempotency key reused with changed content. Native `AbortError` is preserved.

---

## Messaging v2 contract (`/notify/v2`) — methods not yet available

> **Contract-only:** The types below are exported for cross-client integration work. Runtime SDK methods and live endpoint availability land in later reviewed changes. Existing partner-based methods above remain unchanged throughout the 1.x compatibility period.

Every successful Messaging v2 operation uses a versioned envelope:

```typescript
interface ApiResponse<T> {
  api_version: 2
  data: T
}
```

Every resource request selects an explicit acting perspective. Store author projections expose the store only—never the human operator:

```typescript
type MessagingPerspective =
  | { kind: 'buyer' }
  | { kind: 'store'; store_id: string }

type MessageAuthor =
  | { side: 'buyer'; buyer: BuyerSummary }
  | { side: 'store'; store: StoreSummary }
```

The public hierarchy is one all-time Buyer/Store conversation containing isolated General, Listing, and Order thread cards. The conversation itself contains no loose messages. `ThreadCard` correlates `kind` with its matching `ThreadSubject`, so a Listing card cannot carry an Order subject.

```typescript
type ThreadSubject =
  | { kind: 'general' }
  | {
      kind: 'listing'
      listing_id: string
      title: string
      image_url: string | null
      availability: 'active' | 'sold' | 'inactive' | 'unknown'
    }
  | {
      kind: 'order'
      order_id: string
      short_id: string
      listing_title: string
      image_url: string | null
      order_status: string
    }

interface ConversationSummary {
  id: ConversationId
  buyer: BuyerSummary
  store: StoreSummary
  last_thread: ThreadCard | null
  unread_count: number
  last_activity_at: string
  preferences: { archived: boolean; muted: boolean }
  created_at: string
  updated_at: string
}
```

Thread timelines are ascending sequences of canonical human messages and typed server system events. Listing-to-Order and Order-to-Listing links correlate direction with the related subject at compile time.

```typescript
type ThreadTimelineItem =
  | { kind: 'message'; message: ThreadMessage }
  | { kind: 'system'; event: ThreadSystemEvent }

interface MessagePage {
  items: ThreadTimelineItem[]
  older_cursor: MessagingCursor | null
  newer_cursor: MessagingCursor | null
  has_older: boolean
  has_newer: boolean
}
```

Message sends require a caller-owned `client_message_id`. The eventual SDK method maps that value to `Idempotency-Key`, omits it from request JSON, and returns the canonical accepted/deduplicated result. Callers retain the same identifier after ambiguous failure. Message bodies remain required after trimming and are limited to 1–2,000 characters.

```typescript
interface SendThreadMessageInput {
  client_message_id: string
  body: string
  reply_to_message_id?: MessageId
  attachment_ids?: string[]
}

interface SendThreadMessageResult {
  message: ThreadMessage
  deduplicated: boolean
  policy: { body_modified: boolean; notices: string[] }
}
```

Message pagination accepts `before` or `after`, never both. Read state advances monotonically by a committed message or system-event ID. Optional attachment declarations remain capability-gated; clients hide controls until the server reports the capability enabled. Ambiguous historic partner messages use exported read-only Legacy archive types and cannot be sent to, marked unread, or used for typing.

Messaging-specific `APIError` values can be narrowed without parsing arbitrary error text:

```typescript
try {
  // Future perspective-scoped Messaging v2 method.
} catch (error) {
  if (isMessagingAPIError(error, 'cursor_expired')) {
    // Discard the expired cursor and perform an authoritative refetch.
  }
}
```

The exported error vocabulary covers validation, authorization, missing resources, context/idempotency/cursor conflicts, blocking, capability and upgrade gates, rate limits, temporary/internal failures, and `network_error`. `RealtimeProtocolError` and `RealtimeUnavailableError` provide stable messages without echoing untrusted realtime frames.

---

## Notifications Module (`/notify/notifications`)

### `GET /notify/notifications` — List notifications

**Auth:** Protected  
**Query:** `page?`  
**Response:** `{ data: Notification[], unread_count: number, page: number }`

```typescript
interface Notification {
  id: string
  user_id: string
  type: 'order' | 'message' | 'price_drop' | 'offer' | 'payout' | 'system'
  title: string
  body: string
  metadata: string | null
  read_at: string | null
  created_at: string
}
```

---

### `POST /notify/notifications/read` — Mark notifications as read

**Auth:** Protected  
**Body:** `{ ids?: string[] }` _(omit to mark all as read)_  
**Response:** `200 { ok: true }`

---

## Mailer Module (`/notify/email`)

### `POST /notify/email` — Send transactional email

**Auth:** Protected  
**Body:** `{ template: MailerTemplate, to: string, variables: Record<string, string> }`  
**Response:** `200 { ok: true }`

**Available templates (39):** `welcome`, `email-verification`, `password-reset`, `new-login`, `2fa-enabled`, `2fa-disabled`, `account-suspended`, `order-created`, `order-confirmed`, `order-shipped`, `order-delivered`, `order-cancelled`, `seller-new-order`, `seller-ship-reminder`, `payment-success`, `payment-failed`, `payout-complete`, `new-message`, `store-created`, `listing-sold`, `review-received`, `price-drop`, `weekly-digest`, `session-revoked`, `password-changed`, `linked-account-connected`, `seller-onboarding-complete`, `store-follower`, `listing-expired`, `vazi-outfit-match`, `seller-payout-failed`, `offer-received`, `offer-accepted`, `cart-abandoned`, `wishlist-back-in-stock`, `order-disputed`, `dispute-resolved`, `address-changed`, `payment-method-added`

---

## Share URLs (`go.mitumba.africa`)

Pure helpers, with no network call, for the canonical share links that open the Mitumba app when it's installed and otherwise show a rich preview. Use them for every share button, `navigator.share` call and clipboard fallback. Never hand-build these URLs.

```ts
import { listingShareUrl, storeShareUrl, baleShareUrl } from '@mitumba/sdk'

listingShareUrl('3f9c0d2e4b7a41e8a5c6d7e8f9a0b1c2') // https://go.mitumba.africa/l/3f9c0d2e4b7a41e8a5c6d7e8f9a0b1c2
storeShareUrl('Mama-Wanjiku')                       // https://go.mitumba.africa/s/mama-wanjiku
baleShareUrl(baleId, { origin: process.env.NEXT_PUBLIC_SHARE_ORIGIN }) // staging override
```

| Function | Input rule | Throws |
|---|---|---|
| `listingShareUrl(id, options?)` | 32 hex characters (case-insensitive) | `TypeError` for anything else |
| `storeShareUrl(slug, options?)` | `a-z0-9` words joined by single hyphens, ≤ 64 | `TypeError` |
| `baleShareUrl(id, options?)` | 32 hex characters | `TypeError` |

`options.origin` defaults to `DEFAULT_SHARE_ORIGIN` (`https://go.mitumba.africa`). It must be an `https://` origin, or `http://localhost` for development, with no path, query or credentials.

## Shared Types Quick Reference

### Enums

```typescript
type UserRole = 'buyer' | 'seller' | 'bale_seller' | 'admin'
type SellerType = 'individual' | 'bale'
type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected'
type Condition = 'new' | 'like_new' | 'good' | 'fair'
type ListingStatus = 'draft' | 'active' | 'sold' | 'removed'
type OrderStatus = 'created' | 'payment_pending' | 'paid' | 'seller_confirmed'
               | 'shipped' | 'delivered' | 'completed' | 'cancelled' | 'disputed'
type PaymentStatus = 'initiated' | 'funded' | 'failed' | 'refunded' | 'cancelled'
type GarmentType = 'top' | 'bottom' | 'shoes' | 'accessory' | 'dress' | 'outerwear' | 'bag' | 'kids'
type SubscriptionTier = 'free' | 'pro' | 'premium'
type NotificationType = 'order' | 'message' | 'price_drop' | 'offer' | 'payout' | 'system'
type PaymentMethodType = 'mpesa' | 'mpesa_till' | 'airtel' | 'telkom' | 'card'
type LinkedAccountProvider = 'google' | 'apple'
```

---

## IAM Module (`/auth/iam`, `/auth/orgs`)

IAM users are operator principals scoped to one organization. They are separate from consumer accounts. Root continues to use the ordinary Auth module.

### `POST /auth/iam/login` — Start IAM sign-in

**Auth:** Public  
**Body:** `{ org: string, email: string, password: string }` where `org` is a 12-digit organization ID (plain, spaced, or hyphenated) or an organization alias.  
**Response:** either:

```typescript
{ access_token, refresh_token, expires_in: 900, principal_type: 'iam', org_id, second_factor_enrolled: false }
```

or:

```typescript
{ requires_2fa: true, temp_token, methods: { id, type: 'totp' | 'passkey', label }[] }
```

**Errors:** `invalid_input` (400), `invalid_credentials` (401), `organization_suspended` (403), `principal_disabled` (403), `too_many_attempts` (429)

### `POST /auth/iam/login/2fa` — Finish IAM sign-in with TOTP or backup code

**Auth:** Public; temporary sign-in token  
**Body:** `{ temp_token: string, code: string, method_id?: string }`  
**Response:** IAM token response  
**Errors:** `invalid_input` (400), `invalid_code` (400), `expired` (401), `too_many_attempts` (429)

### `POST /auth/iam/login/passkey/start` — Start IAM passkey verification

**Auth:** Public; temporary sign-in token  
**Body:** `{ temp_token: string }`  
**Response:** `{ options: PublicKeyCredentialRequestOptionsJSON }`  
**Errors:** `invalid_input` (400), `not_found` (400), `expired` (401), `too_many_attempts` (429)

### `POST /auth/iam/login/passkey/finish` — Finish IAM passkey verification

**Auth:** Public; temporary sign-in token  
**Body:** `{ temp_token: string, credential: AuthenticationResponseJSON }`  
**Response:** IAM token response  
**Errors:** `invalid_input` (400), `invalid_code` (400), `expired` (400/401), `too_many_attempts` (429)

### `POST /auth/iam/activate` — Activate an invited IAM user

**Auth:** Public; one-time activation code  
**Body:** `{ org: string, email: string, code: string, password: string }`  
**Response:** `{ ok: true, next_step: string }`  
**Errors:** `invalid_input` (400), `invalid_activation` (400), `too_many_attempts` (429)

### `POST /auth/iam/refresh` — Rotate an IAM session

**Auth:** Public; refresh token  
**Body:** `{ refresh_token: string }`  
**Response:** IAM token response  
**Errors:** `invalid_input` (400), `invalid_token` (401), `token_expired` (401), `session_revoked` (401)

### `POST /auth/iam/logout` — End an IAM session

**Auth:** Public; refresh token  
**Body:** `{ refresh_token: string }`  
**Response:** `{ ok: true }`

### `GET /auth/iam/me` — Get the current IAM principal

**Auth:** IAM session  
**Response:**

```typescript
{
  id, email, display_name, status,
  organization: { id, display_id, alias, name, kind, status, parent_id, created_at, updated_at },
  permissions: AdminPermission[],
  two_factor_methods_count: number,
  backup_codes_remaining: number,
  admin_enrolment_required: boolean
}
```

### IAM second-factor management

- `GET /auth/iam/2fa/methods` → `{ methods: TwoFactorMethod[] }`
- `POST /auth/iam/2fa/methods` body `{ type: 'totp' | 'passkey', label?: string }`
  - TOTP response: `{ id, otpauth_uri, secret }`
  - Passkey response: `{ method_id, options }`
- `POST /auth/iam/2fa/methods/:id/verify` body `{ code }` → `{ ok: true, backup_codes? }`
- `POST /auth/iam/2fa/methods/:id/passkey/finish` body `RegistrationResponseJSON` → `{ ok: true, backup_codes? }`

**Auth:** IAM session. SMS and email are not supported as IAM factors.

### `GET /auth/orgs` — List organizations

**Auth:** Root/global operator with organization-management permission  
**Response:** `{ organizations: OrganizationSummary[], kinds: ('product' | 'department' | 'team')[] }`

### `POST /auth/orgs` — Create an organization

**Auth:** Root/global operator with organization-management permission  
**Body:** `{ alias, name, kind, parent_id? }`  
**Response:** `201 { organization }`  
**Errors:** `invalid_input` (400), `invalid_alias` (400), `invalid_kind` (400), `parent_not_found` (400), `alias_taken` (409)

### `PATCH /auth/orgs/:orgId` — Update an organization

**Auth:** Root/global operator with organization-management permission  
**Body:** `{ name?: string, status?: 'active' | 'suspended' }`  
**Response:** `{ organization }`  
**Errors:** `invalid_input` (400), `not_found` (404)

Suspending an organization immediately ends its IAM sessions.

### `GET /auth/orgs/:orgId/iam-users` — List IAM users

**Auth:** Root/global operator with organization-management permission  
**Response:** `{ organization, iam_users: IamUser[], grantable_permissions: AdminPermission[] }`

### `POST /auth/orgs/:orgId/iam-users` — Create an IAM user

**Auth:** Root/global operator with organization-management permission  
**Body:** `{ email, display_name?, permissions?: AdminPermission[] }`  
**Response:**

```typescript
{
  iam_user: IamUser,
  activation: { code, expires_at, org_id, org_alias, org_display_id }
}
```

The activation code is returned once.  
**Errors:** `invalid_input` (400), `permission_not_grantable` (400), `domain_not_permitted` (403), `not_found` (404), `email_taken` (409), `organization_suspended` (409)

### IAM-user administration

- `POST /auth/orgs/:orgId/iam-users/:id/permissions` body `{ permission }` → `{ ok, permissions }`
- `DELETE /auth/orgs/:orgId/iam-users/:id/permissions/:permission` → `{ ok, revoked, permissions }`
- `POST /auth/orgs/:orgId/iam-users/:id/status` body `{ status: 'active' | 'disabled' }` → `{ ok, status }`
- `POST /auth/orgs/:orgId/iam-users/:id/activation` → `{ activation }`

**Auth:** Root/global operator with organization-management permission. Disabling a user or revoking a permission immediately ends that principal's sessions.

### Passkey step-up

- `POST /auth/iam/step-up/passkey/start` body `{ purpose: 'ops_link' | 'ops_unlink' }` → `{ options }` (`iam.stepUpPasskeyStart`)
- `POST /auth/iam/step-up/passkey/finish` body `{ purpose, credential }` → `{ proof, expires_at }` (`iam.stepUpPasskeyFinish`)

**Auth:** IAM session. The proof is short-lived, single use, and only good for its purpose and session.  
**Errors:** `unauthorized` (401), `no_passkey` (400), `expired` (400), `passkey_unverified` (401), `rate_limited` (429)

## Ops companion (`/auth/iam/ops-companion`, `/auth/ops-companion`)

Linking a device to an operator account (`client.opsCompanion`). Devices sign with an ECDSA P-256 key; `opsCompanionMessages` gives the strings, `normaliseOpsCode` normalises a typed code.

Operator (IAM session):

- `POST /auth/iam/ops-companion/link/start` body `{ proof }` → `{ link_attempt_id, code_expires_at }` (`startLink`)
- `POST /auth/iam/ops-companion/link/:id/verify-email` body `{ code }` → `{ qr, token, fallback_code, expires_at }` (`verifyLinkEmail`)
- `POST /auth/iam/ops-companion/link/:id/renew` → same (`renewLink`)
- `GET /auth/iam/ops-companion/link/:id` → `{ status: 'pending' | 'code_expired' | 'expired' | 'cancelled' } | { status: 'linked', device }`, about 20 s per call (`waitForLink`)
- `DELETE /auth/iam/ops-companion/link/:id` (`cancelLink`)
- `GET /auth/iam/ops-companion/devices` → `{ data: OpsDevice[], limit }` (`listDevices`)
- `DELETE /auth/iam/ops-companion/devices/:id` body `{ proof }` (`unlinkDevice`)

Device:

- `POST /auth/ops-companion/devices` (no session) body `OpsLinkDeviceInput` → `{ device_id, access_token, refresh_token, expires_in, refresh_expires_at, account }` (`linkDevice`)
- `POST /auth/ops-companion/session/nonce` (no session) body `{ device_id, refresh_token }` → `{ nonce, expires_in }` (`refreshNonce`)
- `POST /auth/ops-companion/session/refresh` (no session) body `{ device_id, refresh_token, nonce, signature }` → `OpsDeviceSession` (`refresh`)
- `GET /auth/ops-companion/me` → `{ account, device }` (`me`)
- `PATCH /auth/ops-companion/devices/me` body `{ name?, remember?, push_token? }` → `{ device }` (`updateDevice`). `push_token` (`ExponentPushToken[...]`, or null) is also accepted by `linkDevice`.
- `DELETE /auth/ops-companion/devices/me` (`signOut`)

Alerts on the device (device access token):

- `GET /notify/ops/alerts` query `cursor?, unseen?=1, kind?` → `{ data: OpsAlert[], next_cursor, limit }`, last 30 days, newest first (`listAlerts`)
- `GET /notify/ops/alerts/:id` → `{ alert: OpsAlertDetail }` with `seen_by` and `history` (`getAlert`)
- `POST /notify/ops/alerts/:id/seen` body `{ via?: 'app' | 'push_tap' }` → `{ already_seen }` (`markAlertSeen`)
- `GET /notify/ops/preferences` → `{ preferences: OpsAlertPreferences }` (`getAlertPreferences`)
- `PATCH /notify/ops/preferences` body `{ kinds?, quiet_hours? }` → `{ preferences }` (`updateAlertPreferences`)

Alerts in the console (IAM session):

- `GET /notify/ops/console/alerts` query `recipient?, event_id?, cursor?` → `{ data: OpsAlertHistoryItem[], next_cursor }`; another operator's need `roles:grant` (`listAlertHistory`)
- `POST /notify/ops/console/alerts/:id/seen` → `{ already_seen }` (`markAlertSeenInConsole`)
- `GET` / `PATCH /notify/ops/console/preferences` as on the device (`getConsoleAlertPreferences`, `updateConsoleAlertPreferences`)

A push's `data` is `{ alertId, kind, priority, path }`; open the alert by `alertId` and call `markAlertSeen(alertId, { via: 'push_tap' })` when its notification is tapped.

**Errors:** `unauthorized` (401), `device_revoked` (401), `invalid_signature` (400, 401), `invalid_input` (400), `linking_unavailable` (403), `step_up_required` (403), `forbidden` (403), `not_found` (404), `device_limit` (409), `kind_locked` (409), `code_invalid` (400, with `tries_left`), `code_expired` (410), `link_expired` (410), `too_many_tries` (429), `rate_limited` (429)

## Identity provider (`/admin/clients`, `/auth/oidc/keys`)

These are operator endpoints for the OIDC provider. Relying parties discover the endpoints at `GET /auth/oauth/openid-configuration` and verify tokens against `GET /auth/oauth/jwks.json`. The issuer is `https://api.mitumba.africa`.

### Sign-in clients — `sdk.admin.*OAuthClient*`

**Auth:** an operator holding `clients:manage`

| Method | Endpoint | Response |
|---|---|---|
| `listOAuthClients()` | `GET /admin/clients` | `{ clients: OAuthClientSummary[] }` |
| `getOAuthClient(id)` | `GET /admin/clients/:clientId` | `OAuthClient` (adds `redirect_uris`, `scopes`) |
| `registerOAuthClient(input)` | `POST /admin/clients` | `201 RegisteredOAuthClient` |
| `deactivateOAuthClient(id)` | `POST /admin/clients/:clientId/deactivate` | `{ ok: true, is_active: false }` |
| `setOAuthClientRedirectUris(id, uris)` | `PUT /admin/clients/:clientId/redirect-uris` | `{ ok: true, redirect_uris }` |
| `setOAuthClientScopes(id, scopes)` | `PUT /admin/clients/:clientId/scopes` | `{ ok: true, scopes }` |

- **Registering:** a `confidential` client gets a `client_secret`. It appears **only** in the registration response, because only its hash is stored. A `public` client (SPA or mobile) has no secret and must use PKCE.
- **Redirect URIs** match exactly, with no wildcards or prefixes. Each `PUT` replaces the whole set atomically.
- **Deactivating:** clients are deactivated, never deleted.

**Errors:** `invalid_input` (400), `not_found` (404), `forbidden` (403)

### Signing keys — `sdk.admin.listOidcSigningKeys()`, `sdk.admin.rotateOidcSigningKey()`

**Auth:** an operator holding `oidc:rotate_keys`

- `GET /auth/oidc/keys` → `{ keys: OidcSigningKey[] }`
  - Ordered current, then previous, then retired.
  - Each entry has `kid`, `alg`, `status`, `created_at` and `rotated_at`. Key material is never returned.
- `POST /auth/oidc/keys/rotate` → `201 { ok: true, kid }`
  - The new key becomes `current`, the old current becomes `previous` (still published in JWKS), and the old previous is `retired`.
  - Every rotation is recorded on the admin audit trail.

Do not rotate twice within one id_token lifetime (1 hour). Doing so retires a key that signed tokens still in use.

**Errors:** `forbidden` (403), `not_configured` (503, the key-encryption secret is missing and nothing was written)
