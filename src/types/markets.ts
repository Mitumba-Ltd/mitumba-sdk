/**
 * Platform markets: the countries Mitumba operates in (or plans to).
 *
 * The backend owns the registry and serves it at `GET /markets`. Clients read it at runtime and
 * never hardcode a country, a currency, a calling code or a region name.
 *
 * `code` is UPPERCASE ISO 3166-1 alpha-2 (`"KE"`). `slug` is the lowercase URL form (`"ke"`).
 */

import type { IdentityDocumentType } from './identity'

export type MarketStatus = 'active' | 'coming_soon'

export interface MarketCurrency {
  /** ISO 4217 alpha-3, e.g. `"KES"`. */
  code: string
  /** The currency's real exponent: 2 for KES, 0 for UGX. */
  minor_unit: number
  symbol: string
  /** A locale that formats this currency correctly, e.g. `"en-KE"`. */
  locale: string
}

export interface MarketPhone {
  /** With the plus, e.g. `"+254"`. */
  calling_code: string
  /** Allowed digit counts after the calling code, without a trunk `0`. */
  national_length: number[]
  /** A valid example in E.164, for placeholders. */
  example: string
}

/** How a market names and shapes a business's tax identifier (the KRA PIN in Kenya). */
export interface MarketBusinessTaxId {
  /** What the market calls it, e.g. `"KRA PIN"`. Display text. */
  label: string
  /** A valid example for placeholders and helper text, e.g. `"A123456789Z"`. */
  example: string
  /**
   * A regular expression, as source only (no delimiters, no flags), that the identifier matches once
   * surrounding whitespace is removed and it is upper-cased, e.g. `"^[AP]\\d{9}[A-Z]$"`.
   */
  pattern: string
}

/** One kind of identity document a market accepts. */
export interface MarketIdentityDocument {
  /** The value to send as `document_type` when starting an identity check. */
  id: IdentityDocumentType
  /** What the market calls it, e.g. `"National ID"`. Display text. */
  label: string
}

/** The current version of each agreement a person accepts in a market, as recorded when they accept it. */
export interface MarketAgreementVersions {
  /** Send as `agreements.seller_terms` when opening a retail shop. */
  seller_terms: string
  /** Send as `agreements.wholesale_terms` in the wholesale application. */
  wholesale_terms: string
  /** Send as `consent_version` when an identity check starts. */
  privacy: string
  /** Send as `biometric_consent_version` for a selfie check. */
  biometric_consent: string
}

/**
 * A network a person can save as a payment method in a market: a wallet brand or a till number. Whether it can take a payment
 * right now is not said here.
 */
export interface MarketPaymentNetwork {
  /** Stable lowercase id, the `network` of `settings.addPaymentMethod`. */
  id: string
  /** Display name. */
  label: string
  /** The brand mark to draw (a brand id; a till shares its wallet's mark). */
  mark: string
  /** What to ask for: `phone` is a phone number of the market, `till` is a 5 to 7 digit till number. */
  detail: 'phone' | 'till'
}

export interface Market {
  code: string
  slug: string
  name: string
  /** Only `active` markets can transact. `coming_soon` markets are discoverable only. */
  status: MarketStatus
  currency: MarketCurrency
  locale: {
    /** BCP 47 tag, e.g. `"en-KE"`. */
    default: string
    /** IANA zone, e.g. `"Africa/Nairobi"`. */
    timezone: string
  }
  phone: MarketPhone
  /** What the market calls its first-level administrative region, e.g. County / Counties. */
  regions: { label: string; plural: string }
  /** Buyer-visible payment rails, never a provider name, and the networks a person can save as a payment method. */
  payments: { method_types: string[]; networks: MarketPaymentNetwork[] }
  /** Fulfilment methods offered in this market. */
  fulfilment_methods: string[]
  /**
   * The market's business tax identifier. Always returned by the backend; optional here so a build
   * against an older backend still types. Fall back to a neutral "business tax ID" when absent.
   */
  business_tax_id?: MarketBusinessTaxId
  /**
   * The identity documents the market accepts, in display order. Always returned by the backend;
   * optional here so a build against an older backend still types. Fall back to a neutral
   * "government-issued ID" when absent.
   */
  identity_documents?: MarketIdentityDocument[]
  /**
   * The current version of each agreement a person accepts in the market. Always returned by the backend; optional
   * here so a build against an older backend still types. Fall back to the last known version when absent.
   */
  agreement_versions?: MarketAgreementVersions
}

export interface MarketsResponse {
  version: 1
  markets: Market[]
  updated_at: string
}

/** A first-level administrative region of a market, e.g. a county in Kenya. */
export interface MarketRegion {
  /** Stable lowercase slug, e.g. `"trans-nzoia"`. */
  id: string
  /** The canonical name the platform stores, e.g. `"Trans-Nzoia"`. Send this, not free text. */
  name: string
}

export interface MarketRegionsResponse {
  version: 1
  /** UPPERCASE ISO 3166-1 alpha-2, e.g. `"KE"`. */
  market_code: string
  /** Singular and plural labels for the region field, e.g. County / Counties. */
  label: string
  plural: string
  /** Regions in display (alphabetical) order. */
  regions: MarketRegion[]
  updated_at: string
}

/** How a market's seller commission is worked out on the items' amount of one order. */
export interface MarketCommissionSchedule {
  /** Basis points of the items' amount: `230` is 2.3%. */
  rate_bps: number
  /** A fixed part, in the currency's minor units: `1500` is KES 15. */
  fixed_minor: number
  /** When set, the fixed part is at most this many basis points of the items' amount. */
  fixed_max_rate_bps: number | null
  /** When set, the whole commission never exceeds this many minor units. */
  cap_minor: number | null
}

/**
 * Why a request was refused for want of a market. `market_unresolved` (422): the server could not tell which
 * market the request belongs to (an unknown phone prefix, or an order, store or city with no market), and it
 * never guesses one. `market_not_supported` (409): the market is known but cannot transact yet.
 */
export type MarketRefusalCode = 'market_unresolved' | 'market_not_supported'

/** The error body of a market refusal. */
export interface MarketRefusal {
  error: MarketRefusalCode
  message?: string
}

/** `GET /markets/:code/fees`: what a seller is charged in one market. */
/** `markets.listingPricing(code)`: how a listing is priced in one market. Amounts are whole units of `currency`. */
export interface MarketListingPricingResponse {
  version: 1
  market_code: string
  currency: string
  /** The lowest price a live piece may have. */
  min_price: number
  /** The rounding steps a bulk reprice may use, 1 first (no rounding), ascending. */
  reprice_steps: number[]
  updated_at: string
}

export interface MarketFeesResponse {
  version: 1
  /** UPPERCASE ISO 3166-1 alpha-2, e.g. `"KE"`. */
  market_code: string
  /** ISO 4217 alpha-3. Every amount in this response is in this currency's minor units. */
  currency: string
  retail: { commission: MarketCommissionSchedule }
  bale: { commission: MarketCommissionSchedule }
  /** VAT on Mitumba's fees; `enabled` is false until Mitumba is registered in the market. */
  vat: { enabled: boolean; rate_bps: number }
  updated_at: string
}

// ── The waiting list for a market that is not open yet ──

/** The consent text a join was made under. Show the text of the version you send. */
export type MarketWaitlistConsentVersion = 'v1'

/** The current consent version. */
export const MARKET_WAITLIST_CONSENT_VERSION: MarketWaitlistConsentVersion = 'v1'

/** Join a market's list with an email address or a phone number of that market, not both. */
export type JoinMarketWaitlistInput = {
  /** A market that is not open yet (its `status` in `markets.list` is `coming_soon`). Case does not matter. */
  market_code: string
  consent_version: MarketWaitlistConsentVersion
} & ({ email: string; phone?: never } | { phone: string; email?: never })

/** Join with the signed-in account's own verified contact. */
export interface JoinMarketWaitlistAsAccountInput {
  market_code: string
  consent_version: MarketWaitlistConsentVersion
  /** Which verified contact to use. Left out: the verified phone, else the verified email. */
  via?: 'email' | 'phone'
}

/** `added`: the contact is on the list now (including one that had unsubscribed). `already_on_list`: it was already. */
export interface MarketWaitlistResult {
  status: 'added' | 'already_on_list'
}

/**
 * Why a join is refused: `market_not_found` (404), `market_open` (409, the market already takes orders),
 * `invalid_phone` (400, not a number of that market), `invalid_input` (400), `no_verified_contact` (409, account join),
 * `rate_limited` (429) and `waitlist_unavailable` (503).
 */
export type MarketWaitlistErrorCode =
  | 'market_not_found' | 'market_open' | 'invalid_phone' | 'invalid_input' | 'no_verified_contact' | 'rate_limited' | 'waitlist_unavailable' | 'invalid_token'

/** `admin.marketWaitlistCounts`: the people waiting for a market, counts only. Never a contact. */
export interface MarketWaitlistCount {
  market_code: string
  /** Email contacts still subscribed. */
  email: number
  /** Phone contacts still subscribed. */
  phone: number
  /** `email` plus `phone`. */
  total: number
  /** Contacts that unsubscribed. */
  unsubscribed: number
}
