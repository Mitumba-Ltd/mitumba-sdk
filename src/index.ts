import { APIClient } from './client'
import { MitumbaClientConfig } from './types'
import { AuthModule } from './modules/auth'
import { StepUpModule } from './modules/step-up'
import { AppApprovalModule } from './modules/app-approval'
import { OpsCompanionModule } from './modules/ops-companion'
import { OAuthModule } from './modules/oauth'
import { ListingsModule } from './modules/listings'
import { SearchModule } from './modules/search'
import { OrdersModule } from './modules/orders'
import { PayModule } from './modules/pay'
import { VaziModule } from './modules/vazi'
import { MessagesModule } from './modules/messages'
import { NotificationsModule } from './modules/notifications'
import { StoresModule } from './modules/stores'
import { ReviewsModule } from './modules/reviews'
import { WishlistsModule } from './modules/wishlists'
import { CartModule } from './modules/cart'
import { CheckoutsModule } from './modules/checkouts'
import { SettingsModule } from './modules/settings'
import { MailerModule } from './modules/mailer'
import { BusinessesModule } from './modules/businesses'
import { AdminModule } from './modules/admin'
import { DisputesModule } from './modules/disputes'
import { UploadsModule } from './modules/uploads'
import { DocumentsModule } from './modules/documents'
import { ReportsModule } from './modules/reports'
import { WholesaleModule } from './modules/wholesale'
import { IamModule } from './modules/iam'
import { LogisticsModule } from './modules/logistics'
import { MarketsModule } from './modules/markets'
import { OnboardingModule } from './modules/onboarding'
import { IdentityModule } from './modules/identity'
import { PushModule } from './modules/push'
import { AppModule } from './modules/app'

export class MitumbaClient {
  public readonly api: APIClient
  public readonly auth: AuthModule
  /** Inline step-up: the sheet handler and the ceremonies behind it (ADR-026). */
  public readonly stepUp: StepUpModule
  /** App approval: approve sign-ins by tapping the matching number on a signed-in app install. */
  public readonly appApproval: AppApprovalModule
  public readonly opsCompanion: OpsCompanionModule
  public readonly oauth: OAuthModule
  public readonly listings: ListingsModule
  public readonly search: SearchModule
  public readonly orders: OrdersModule
  public readonly pay: PayModule
  public readonly vazi: VaziModule
  public readonly messages: MessagesModule
  public readonly notifications: NotificationsModule
  public readonly stores: StoresModule
  public readonly reviews: ReviewsModule
  public readonly wishlists: WishlistsModule
  public readonly cart: CartModule
  public readonly checkouts: CheckoutsModule
  public readonly settings: SettingsModule
  public readonly mailer: MailerModule
  public readonly businesses: BusinessesModule
  public readonly admin: AdminModule
  public readonly disputes: DisputesModule
  public readonly uploads: UploadsModule
  public readonly documents: DocumentsModule
  public readonly reports: ReportsModule
  public readonly wholesale: WholesaleModule
  public readonly iam: IamModule
  public readonly logistics: LogisticsModule
  public readonly markets: MarketsModule
  public readonly onboarding: OnboardingModule
  public readonly identity: IdentityModule
  /** Phone pushes: register the device, unregister on sign-out, reply from a notification. */
  public readonly push: PushModule
  /** App-level reads, such as the update policy. */
  public readonly app: AppModule

  constructor(config: MitumbaClientConfig) {
    this.api = new APIClient(config)
    this.auth = new AuthModule(this.api)
    this.stepUp = new StepUpModule(this.api)
    this.appApproval = new AppApprovalModule(this.api)
    this.opsCompanion = new OpsCompanionModule(this.api)
    this.oauth = new OAuthModule(this.api)
    this.listings = new ListingsModule(this.api)
    this.search = new SearchModule(this.api)
    this.orders = new OrdersModule(this.api)
    this.pay = new PayModule(this.api)
    this.vazi = new VaziModule(this.api)
    this.messages = new MessagesModule(this.api)
    this.notifications = new NotificationsModule(this.api)
    this.stores = new StoresModule(this.api)
    this.reviews = new ReviewsModule(this.api)
    this.wishlists = new WishlistsModule(this.api)
    this.cart = new CartModule(this.api)
    this.checkouts = new CheckoutsModule(this.api)
    this.settings = new SettingsModule(this.api)
    this.mailer = new MailerModule(this.api)
    this.businesses = new BusinessesModule(this.api)
    this.admin = new AdminModule(this.api)
    this.disputes = new DisputesModule(this.api)
    this.uploads = new UploadsModule(this.api)
    this.documents = new DocumentsModule(this.api)
    this.reports = new ReportsModule(this.api)
    this.wholesale = new WholesaleModule(this.api)
    this.iam = new IamModule(this.api)
    this.logistics = new LogisticsModule(this.api)
    this.markets = new MarketsModule(this.api)
    this.onboarding = new OnboardingModule(this.api)
    this.identity = new IdentityModule(this.api)
    this.push = new PushModule(this.api)
    this.app = new AppModule(this.api)
  }

  /**
   * Set the access token for authenticated requests.
   * Optionally pass a refresh token to enable automatic token rotation.
   */
  public setToken(token: string, refreshToken?: string) {
    this.api.setToken(token, refreshToken)
  }

  /**
   * Set both tokens explicitly. Preferred — prevents dropping the refresh token.
   */
  public setSession(tokens: { access_token: string; refresh_token: string }) {
    return this.api.setSession(tokens)
  }

  /**
   * Get the current access token.
   */
  public getToken(): string | undefined {
    return this.api.getToken()
  }

  /**
   * Clear the current tokens.
   */
  public clearToken() {
    this.api.clearToken()
  }

  /**
   * Hydrate tokens from persistent store (call on app boot).
   */
  public hydrate(): Promise<void> {
    return this.api.hydrate()
  }

  /**
   * Check if user has a stored session.
   */
  public isAuthenticated(): Promise<boolean> {
    return this.api.isAuthenticated()
  }
}

export * from './types'
export { APIClient, APIError, isSessionEnded, isMarketUnresolved, isMarketLocked, isIdempotencyKeyReused, isIdempotencyInProgress, isStaleListingEdit } from './client'
export { createIdempotencyKey } from './idempotency'
export { MemoryTokenStore, IDBTokenStore, createTokenStore } from './token-store'
export type { TokenStore } from './token-store'
export { AuthModule } from './modules/auth'
export { StepUpModule, STEP_UP_GRANT_HEADER, StepUpCancelledError, isStepUpCancelled, stepUpRequirementOf } from './modules/step-up'
export type * from './types/step-up'
export { PasskeysApi, DevicesApi } from './modules/passkeys'
export { AppApprovalModule, approverMessages } from './modules/app-approval'
export { OpsCompanionModule, normaliseOpsCode, opsCompanionMessages } from './modules/ops-companion'
export { OAuthModule, isConsentRequired } from './modules/oauth'
export { ListingsModule, mustUseVariants, notReadyToPublish } from './modules/listings'
export { MAX_LISTING_TAGS, MAX_LISTING_TAG_LENGTH, normalizeListingTags, type ListingTagsError } from './listing-tags'
export { SearchModule, SavedSearchesModule, understoodChips, type UnderstoodChip } from './modules/search'
export { OrdersModule } from './modules/orders'
export { PayModule } from './modules/pay'
export { VaziModule } from './modules/vazi'
export { MessagesModule } from './modules/messages'
export { NotificationsModule } from './modules/notifications'
export { StoresModule, SavedRepliesModule, shopsNotTakingOrders, stepUpRequired, type ShopNotTakingOrders } from './modules/stores'
export { ReviewsModule } from './modules/reviews'
export { WishlistsModule } from './modules/wishlists'
export { CartModule } from './modules/cart'
export { cartLineAvailability, isCartLineBuyable, partitionCart, type CartPartition } from './modules/cart-availability'
export { cartGroupsByMarket, type CartMarketGroup } from './modules/cart-markets'
export {
  firstUnchosenOption, initialSelection, linkSlug, selectionFromParams, selectionToParams, valueState, variantForSelection,
  type PickableListing, type ValueState, type VariantSelection,
} from './modules/variant-picker'
export {
  categoriesBySection, categorySection, isConditionAllowed, isNewOnlyCategory, type CategoriesBySection,
  AUDIENCE_LABELS, AUDIENCE_TABS, LISTING_AUDIENCES, audienceTabCount, categoryLeaves, findCategory, flattenCategoryTree,
  searchCategoryLeaves, type CategoryChoice,
  attributeChoices, attributeFilterParam, missingRequiredAttributes, sizeSystemsFor,
} from './modules/categories'
export { CheckoutsModule, checkoutRefusal } from './modules/checkouts'
export { SettingsModule } from './modules/settings'
export { MailerModule } from './modules/mailer'
export { BusinessesModule } from './modules/businesses'
export { AdminModule } from './modules/admin'
export { DisputesModule } from './modules/disputes'
export { UploadsModule } from './modules/uploads'
export { DocumentsModule, isDocumentId } from './modules/documents'
export { ReportsModule } from './modules/reports'
export { WholesaleModule, WHOLESALE_STORE_HEADER, forWholesaleStore } from './modules/wholesale'
export { IamModule } from './modules/iam'
export { LogisticsModule } from './modules/logistics'
export { MarketsModule } from './modules/markets'
export {
  ORIGIN_COUNTRIES, ORIGIN_NAMES, MAX_ORIGINS, isOriginCode, originName, originNames, originCodeFromText, readOrigins, originOptions,
} from './origins'
export type { OriginCountry } from './origins'
export { OnboardingModule } from './modules/onboarding'
export { IdentityModule } from './modules/identity'
export { PushModule } from './modules/push'
export { AppModule } from './modules/app'
export {
  activeMarkets,
  findMarket,
  findRegion,
  formatAmount,
  formatMoney,
  formatMoneyCompact,
  formatMoneyMinor,
  formatPhone,
  isValidPhone,
  maskPhone,
  minorToMajor,
  normalizePhone,
  regionById,
} from './markets'

export { DEFAULT_SHARE_ORIGIN, listingShareUrl, storeShareUrl, baleShareUrl } from './share'
export type { ShareUrlOptions } from './share'
