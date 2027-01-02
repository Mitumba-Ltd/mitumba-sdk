# @mitumba/sdk

## 6.17.0

### Minor Changes

- ac655b1: Categories menu sections. `listings.getCategoryMenu()` (`GET /listings/categories/menu`) returns `CategoryMenu`: ordered `sections` (Clothing, Shoes and bags, For the home, Buy in bulk) whose items are existing category nodes or the `bales` and `wholesale_shops` links, and up to two `featured` subcategories. Types `CategoryMenuSection`, `CategoryMenuItem`, `CategoryMenuFeatured`; constants `CATEGORY_MENU_SECTION_IDS` and `CATEGORY_MENU_SECTION_LABELS` (English and Kiswahili). Closes #622.

## 6.16.0

### Minor Changes

- 113218d: Audience tabs and shop service figures. `ListingsFeedParams.for` and `SearchParams.for` (an `AudienceTab`: all, women, men, kids, home, bales), `SearchFacets.for` (results per tab), `listings.getAudienceCounts()` and the constants `AUDIENCE_SEARCH_TABS` and `AUDIENCE_SEARCH_TAB_LABELS` (English and Kiswahili). `rating` (`StoreRating`) and `reply_time` (`StoreReplyTime`, a `ReplyTimeBucket` with English and Kiswahili words) on `Store`, `FollowedStore` and `ShopDirectoryEntry`, null with too little data; `REPLY_TIME_BUCKETS` and `REPLY_TIME_LABELS`. Closes #619.

## 6.15.0

### Minor Changes

- db6ee5d: Admin trends and collections name their currency. `getStatsTimeseries` takes an optional `market` and its points may carry `currency_code` (`StatsTimeseriesPoint`). `AdminCollection` and `CreateCollectionInput` gain an optional `market_code`, the market whose currency `min_price` and `max_price` are in. All fields are optional: a client that ignores them keeps working.

## 6.14.0

### Minor Changes

- 63992e5: `OAuthScopeDescription` (`scope`, `access: 'read' | 'write'`, `en`, `sw`). `OAuthConsentRequired.scope_descriptions` and `OAuthConsent.scope_descriptions` list the resource scopes of a consent in English and Kiswahili with a read or write marker (identity scopes are not described). `OidcDiscovery.scopes_supported` now also lists the resource scopes (`account:read`, `listings:read`, `listings:write`, `orders:read`, `shop:manage`).

## 6.13.0

### Minor Changes

- 7110493: `appId` client option: `new MitumbaClient({ baseUrl, appId: 'seller' })`. `auth.login()` and `auth.verify2FA()` send it as the `X-Mitumba-App` header so a session shows which app it belongs to. Lowercase letters, digits, `-` and `_`, 1 to 40 characters; an invalid value is ignored. A label only: it grants nothing. `RequestOptions.headers` cannot override it.
- 8e89134: `UserProfile.has_password?: boolean`: false for an account made with a passkey or a phone number only, so a screen can offer "Add a password" (through the reset link, `auth.forgotPassword`) instead of "Change password". `settings.changePassword()` on such an account fails with `409 password_required`.

## 6.12.0

### Minor Changes

- dc05ecf: Dispute, review and order contract types.

  - `disputes.listForOrder(orderId)` returns every case of an order, newest first (`DisputeList`). `Dispute` carries `version`, and each event an `id`, an `ordinal` and a closed `action` (`DISPUTE_EVENT_ACTIONS`). Every dispute mutation answer carries `dispute`, the record after the write (`DisputeMutationAnswer`). `raise`, `addEvidence`, `respond`, `escalate` and `withdraw` take `idempotencyKey` in their options. New errors: `409 case_under_review`, `409 dispute_already_reported`, `422 contest_needs_substance`.
  - `reviews.getReviewableOrders` also returns `orders`, every order of the caller with the shop and a `reason` (`REVIEW_REASONS`). `getMyOrderReview` carries `reason`. `review_not_allowed` carries `reason`. `Review` has `version`, and `store_id`, `buyer_id` and `order_id` are optional and deprecated: the public list no longer returns them.
  - `Order` carries `delivery_stage` (`DELIVERY_STAGES`) and, for the buyer, `payment_state` (`PAYMENT_STATES`).

## 6.11.0

### Minor Changes

- ca91de2: Three additive fields for apps that take their words and forms from the market's data.

  - `PayoutMethodOption.input` (`phone`, `short_code`, `paybill` or `bank`) and `label_prefix`: what a payout method asks for, so a form is built from `payoutDestinations.get(...).methods` instead of method ids.
  - `AdminIdentityCheck.name_check.source_label`: what the market's rules call the source of a payout name check; `source` is now an open string id.
  - `ServiceUpdateInput.market_code`: the market whose region a county service update names.

## 6.10.0

### Minor Changes

- 7c9078c: Account console: `settings.revokeAllSessions()` (sign out everywhere, #592), `auth.changeEmail`, `confirmEmailChange`, `getEmailChange`, `cancelEmailChange` and `undoEmailChange` (#593), `Session.app` (#594), `oauth.listProducts()` (#595) and `auth.securityActivity()` (#596). Each needs the matching auth worker release.

## 6.9.0

### Minor Changes

- 2726197: Admin: `currency_code: string | null` on `ModerationListing`, `AdminListingItem` and `AdminVaziOutfit`, the currency of their whole-unit prices. Issue #589.
- b5aea12: Payouts: `AddPayoutDestinationInput` accepts any method id a market offers (an open member beside the four known shapes), with whichever fields the method asks for; the server still validates them. `BALE_BUYER_PROFILE_FROM_KES` is deprecated: read the threshold from the `from`, `from_minor` and `currency` of a `buyer_profile_required` refusal. The value is unchanged until the next major removes it. Issues #587 and #588.

## 6.8.0

### Minor Changes

- f22d77a: Disputes: `disputes.declineOffer(disputeId, input?, options?)` now takes an optional `{ reason?, note? }` (`DeclineDisputeOfferInput`, `DISPUTE_OFFER_DECLINE_REASONS`); the request options move to the third argument. A decline keeps the dispute open, so the shop may revise once with the new `disputes.reviseOffer(disputeId, { kind, amount?, note? })`. `DisputeOffer` gains optional `decline_reason`, `decline_note`, `revised` and `revisable`. Issue #581.

## 6.7.0

### Minor Changes

- 9ffc657: Markets: `markets.listingPricing(code)` reads `GET /markets/:code/listing-pricing`, a market's lowest live listing price and bulk reprice steps in whole units of its currency (new `MarketListingPricingResponse`), so a price field can state the floor of the seller's market.

## 6.6.0

### Minor Changes

- d98200b: Admin: `PendingPayoutApproval.currency_code`, and `admin.getPayoutSummary()` now returns `AdminPayoutSummary`, which adds `currency_code` (the one currency of the sums, or null) and `currencies`. Optional fields, additive.

## 6.5.0

### Minor Changes

- 7832dad: Logistics: `logistics.quoteBaskets(input)` prices delivery for each shop basket (`POST /logistics/basket-quotes`), with `cross_border: true` for shops in other markets than the delivery market (new `QuoteBasketsInput`, `QuoteBasketsResponse`, `BasketQuoteResult`, `BasketQuoteOption`, `BasketQuoteHub`, `BasketQuoteDestination`, `BasketUnavailableReason`, `LogisticsMoney`).

  Admin: a currency beside the amounts the console reads. `AdminPayoutItem.currency_code`, `AdminOrderListItem.currency_code`, `AdminOrderDetail.currency_code`, `Dispute.currency_code`, and on `SystemStats` `currency_code` (null when revenue spans several currencies) and `revenue_by_currency`. All optional, so older servers still type-check.

## 6.4.0

### Minor Changes

- e1cee16: Vazi: each piece of an outfit carries `hotspot`, where it sits on the look photo in percent of the photo's width and height (`{ x, y }`, 0 to 100), or `null` when unknown. It is on the items of `vazi.getFeed`, `vazi.getCompleteLook` and `vazi.getOutfit` (`VAZIOutfitItem`, `VAZIOutfitDetailItem`, new `VAZIHotspot`).

## 6.3.0

### Minor Changes

- 0790fd3: Pay: a buyer's payments and refunds by month. `pay.listPayments({ month, cursor, limit, market })` lists the signed-in buyer's payments that moved money and their refunds, newest first, each in its own currency and market, with the buyer-visible method and receipt and no provider (`PaymentsPage`, `PaymentEntry`, `RefundEntry`, `ListPaymentsParams`); `pay.getMonthTotals({ month, market })` gives the month's totals per market and currency (paid, refunded, still owed back, net) and the months that have any (`PaymentMonthTotals`, `PaymentMonthTotal`).
- 1742daf: Buyer returns. `orders.getReturnOptions(orderId)` says what can be returned from an order, with each line's refund and verdict and the shop's window (3, 7 or 14 days from delivery); `orders.createReturn`, `orders.listReturns`, `orders.getReturn` and `orders.cancelReturn` are the buyer's side (reasons `wrong_item`, `damaged`, `not_as_described`, `size`, `changed_mind`; up to 5 photos as private document ids); `orders.listShopReturns`, `orders.respondToReturn` and `orders.markReturnReceived` are the shop's. Types `Return`, `ReturnOptions`, `ReturnsPage`, `ReturnAnswer`, `ReturnStatus`, `ReturnReason`, `ReturnVerdict`, `CreateReturnInput`, `RespondToReturnInput`, `ListReturnsParams`. A return becomes `refund_pending` (the hand-off to refunds) once the shop has the piece; nothing here moves money.
- bd3c9e8: Auth: an invite link and who joined through it (attribution only, no reward). `auth.getInviteLink()` gives the account's code and link, `auth.listInvites({ cursor, limit })` lists the people who joined through it with how many joined and how many placed a first order (`InviteList`, `Invite`, `InviteStatus`, `InviteLink`), and `auth.claimInvite(code)` lets a new account say which link it came through (once, within 14 days of joining; `InviteClaim`).
- 5b0ea00: Your data. `settings.getVisibility()` and `settings.updateVisibility(profile)` choose who sees the name on the account's public reviews (`everyone`, `first_name`, `nobody`; `ProfileVisibility`); `settings.clearHistory(scope)` deletes recently viewed pieces, recent searches or both (`ClearHistoryScope`, `ClearHistoryResult`); `settings.requestDataExport()`, `settings.getDataExportStatus()` and `settings.downloadDataExport(id)` ask for, follow and read a copy of the account's data (`DataExportStatus`, `DataExportRequested`, `DataExportFile`). `auth.requestAccountDeletion` takes an optional `{ reason, note }` (`DeletionReason`, `RequestAccountDeletionInput`); called with options alone it works as before.

## 6.2.0

### Minor Changes

- 5e6075d: `currency` on the price inputs: `LegacyCreateBaleInput`, `UpdateBaleInput` and `SendBaleQuoteInput` take an optional `currency` beside `price_minor` / `unit_minor` (Mitumba-Ltd/mitumba-sdk#550). When sent it must be the shop's own currency.

## 6.1.0

### Minor Changes

- affa004: `minorToMajor(minor, market)` and `formatMoneyMinor(minor, market)`: show the `*_minor` amounts of 6.0.0 without repeating the exponent in every app (Mitumba-Ltd/mitumba-sdk#558).

## 6.0.0

### Major Changes

- 73d10f7: 6.0.0: amounts are minor units with a currency, and the market-specific names are gone (Mitumba-Ltd/mitumba-sdk#550).

  **Breaking.** The 24 `*_kes` fields (whole units of one currency) are removed and replaced by `*_minor` (integer minor units of the `currency` the same object carries). The server has sent both names until now.

  `amount_due`, `amount`, `bpf`, `commission`, `commission_vat`, `est_value`, `failed`, `first_payout_cap`, `freight`, `freight_reimbursement`, `from`, `line`, `listing`, `on_hold`, `paid`, `per_bale`, `per_kg`, `price`, `receive`, `subtotal`, `total`, `unit` and `waiting`: rename `X_kes` to `X_minor`. The doc-comment typo `mount_due_kes` is removed. Objects that carry these amounts now type `currency` (`string`, or `string | null` where the server cannot tell yet: a row not yet filled, a cart spanning currencies). To show an amount, divide by `10 ** minor_unit` of that currency (from `markets.list`) or use `formatMoney`.

  Inputs: send a price as `price_minor` (and `unit_minor` for a quote) with `currency`; the currency must be the shop's own and the amount a whole number of units.

  Also breaking: `PayoutMethodType` and `IdentityDocumentType` are `string` (the server checks them against the market's own list, which `markets.list` returns), and `CheckoutStatusResponse.amount.currency` is `string` (was the literal `'KES'`).

  Added (not breaking): `checkouts.quoteCrossBorder`, `checkouts.createCrossBorder`, `pay.payCrossBorderCheckout`, `GetCheckoutResponse.cross_border`, and their types, for a buyer pricing and paying pieces from another market.

  Migration: rename `*_kes` to `*_minor` for the fields above, read `currency` from the same object, and replace any `KES` literal with it.

## 5.118.0

### Minor Changes

- 0058aed: Disputes: the shop's structured offer and the buyer's answer. `disputes.respond` accepts `offer` (`{ kind: 'refund' | 'partial_refund', amount?, note? }`) with a contest; `disputes.acceptOffer` and `disputes.declineOffer` answer it (both idempotent; types `DisputeOffer`, `DisputeOfferAnswer`, `DisputeOfferKind`); `Dispute.offer` carries the offer and its answer. Orders: `Order` gains `store_id`, `store_name` and `store_slug`, and each `orders.history` row carries the shop's name and slug.
- bce16b4: Reviews: the review form's ratings and answers. `reviews.create` and `reviews.updateReview` accept `piece_rating`, `shop_rating`, `matched_photos` (`yes`, `mostly`, `no`) and `on_time` (`yes`, `late`); `rating` becomes optional on create (send it, or `shop_rating`, equal when both). `Review` and `OwnReview` carry the four fields (`ReviewFormAnswers`, `ReviewMatchedPhotos`, `ReviewOnTime`), and `StoreReviewsPage` gains `avg_piece_rating` and `piece_rating_count`. A review with one `rating` stays valid: its `shop_rating` reads as the `rating` and the other fields are `null`.

## 5.117.0

### Minor Changes

- 645b7ad: Add `listings.getStatuses(ids)`: whether listings are still on sale, by id (1 to 50), from the public `GET /v1/public/listings/status?ids=` (no sign-in, cacheable for a minute). Types `ListingStatusList` and `ListingSaleState` (`available`, `sold`, `unavailable`); `ListingsModule.STATUS_MAX_IDS`.
- 54d3bfc: Reviews: `reviews.updateReview(storeId, reviewId, { rating?, comment?, photos? })` and `reviews.deleteReview(storeId, reviewId)` change or remove the caller's own review within 24 hours of sending it (409 `review_locked` after), and `reviews.getMyOrderReview(orderId)` reads the caller's review of an order with `review_until` and `reviewable` (types `UpdateReviewInput`, `OwnReview`, `OrderReviewState`). `Review.editable_until`, `ReviewableOrder.review_until` (orders are reviewable for 30 days after delivery; `create` refuses with 409 `review_window_closed` after) and `editable_until` on the `create` answer. Checkouts: `CheckoutShopOrder.order_number` and `store_name`.

## 5.116.0

### Minor Changes

- ca0f5d5: Notification settings: `NotificationPreferences.channelEnabled` is a master switch per outside channel (`email`, `push`, `whatsapp`, `telegram`, `sms`) that stops that channel for every event the caller may turn off without changing the category cells; `updatePreferenceSettings` takes `channelEnabled` (only the channels named change). `QuietHours` gains `days` (`QuietDay[]`, named by the day the window starts on; `['sat', 'sun']` is weekends). `Address` carries `market_code`, so an address book can group by market.
- 0724c96: Add `stores.list({ market?, q?, city?, sort?, page?, page_size? })`: the shop directory, with the market's cities and their shop counts for city chips (`ShopDirectoryPage`, `ShopDirectoryEntry`, `ShopDirectoryCity`, `ShopDirectoryParams`). Add `listings.getBrands({ market?, letter? })` (the brands that have pieces on sale, with counts and the index letters; `BrandIndex`) and `listings.getByBrand(slug, params?)` (the feed filtered to one brand). `ListingsFeedParams` gains `market`, `since`, `until` (ISO date or time, bounding the day a piece was listed), `size` (one label or several, matched without regard to case) and `sort: 'newest'` (strictly newest first by `created_at`).
- 6b56b69: Wholesale: saved bale alerts (`wholesale.listBaleAlerts`, `createBaleAlert`, `updateBaleAlert`, `removeBaleAlert`, `markBaleAlertsSeen`, `getBaleAlertBales`; types `BaleAlert`, `BaleAlertInput`, `BaleAlertList`, `BaleAlertCriteria`), a wholesaler's public page (`wholesale.getWholesalerBySlug`, `WholesalerPage`), and `Bale.pieces_min` and `pieces_max` (the range of pieces over its variants on sale, for a card). Payments: `Market.payments.networks` lists the networks a person can save as a payment method (`MarketPaymentNetwork`: `id`, `label`, `mark`, `detail` of `phone` or `till`), and `settings.addPaymentMethod` accepts `{ network, label, detail }` for one of them (errors `unknown_network`, `invalid_phone`, `invalid_till`); `PaymentMethod` gains `network`, `market_code` and `phone`, and the `mobile_money` type.

## 5.115.0

### Minor Changes

- dff7fcf: Cart lines carry their market: `CartItem.market_code`, `currency_code` and `market_orderable`. `cartGroupsByMarket(items)` groups a cart into one group per market, each with the `listing_ids` to pass to `checkouts.create` (one checkout per market).
- 2a9a607: Add counter-offers on restock quotes, one per side, each open 24 hours: `wholesale.counterQuote`, `acceptCounter` and `declineCounter` for the buyer; `acceptBuyerCounter`, `declineBuyerCounter` and `counterBuyerCounter` for the wholesale store. New types `BaleQuoteCounter`, `BaleQuoteCounterInput`, `AcceptedBaleQuoteCounter`, `BaleQuoteCounterCard` and `BaleQuoteCounterStatus`. The request reads carry `counters`, `can_counter` and `counter_to_answer`; a `counter.*` thread line carries `counter`; `QuoteThreadEventType` gains `counter.offered`, `counter.accepted`, `counter.declined` and `counter.expired`.
- 82e703f: Per-shop follow settings: `stores.getFollowSettings(storeId)` and `stores.updateFollowSettings(storeId, { new_pieces?, price_drops?, shop_news? })` with the `FollowSettings` type. `stores.getFollowing` rows carry `new_count` and `follow_settings`, and take `peek` to read the counts without resetting them; `getBySlug` carries `follow_settings` for a follower.
- f55e2b8: Search: `search.suggest` takes `{ q, market }` and returns `shop` suggestions (with `city`, `listing_count`, `logo_url`) of that market, and a `listing_count` on each category; `SearchResponse` gains `close_matches` and `did_you_mean` on an empty first page; `Collection` gains `listing_count` in `search.collections`.
- 28d0650: Add `listings.getSizeGuide({ audience? })`: the public size guide, typical body measurements by audience in cm and label conversions between size systems, with the `SizeGuide`, `SizeGuideMeasurements`, `SizeGuideConversion` and `SizeGuideAudience` types.

## 5.114.0

### Minor Changes

- e2ab5c1: Add `sdk.stepUp.confirm(actionId)`: opens the app's step-up sheet now for a session-tier change that is not itself a request to the server (for example turning on the app lock). The grant is kept in memory for the session requests that follow; closing the sheet rejects with `StepUpCancelledError`.

## 5.113.0

### Minor Changes

- 32d155b: Add `sdk.stepUp`: a pluggable step-up handler (`config.stepUp` or `sdk.stepUp.setHandler`). A request refused with `403 step_up_required` (now carrying a typed `requirement`) calls the app's handler, then is retried once with the grant it returns, so the person never leaves the page. Adds `methods`, `start`, `verify`, `revoke` and `clear`, `StepUpCancelledError`, `isStepUpCancelled`, `stepUpRequirementOf`, `STEP_UP_GRANT_HEADER` and the step-up types. Grants are held in memory only. `RequestOptions.stepUp = false` returns the raw error.

  Closes #512

## 5.112.0

### Minor Changes

- 3ff4f32: Add `wholesale.setOrderCollection(orderId, { starts_at, ends_at })` and `wholesale.clearOrderCollection(orderId)`: when a bale order is collected from the depot. `BaleOrder.collection` (`BaleOrderCollection | null`) carries the slot on the buyer's and the store's order reads.
- ac87aca: Add `stores.getOverview(kind, storeId)`: the Overview of a shop in one read (sales and views of this week and this month against the same stretch before, the last seven days as a series, `is_team_member`, `can_see_money` and `team_count`), with the `ShopOverview` and `OverviewFigure` types. A figure the role may not read is null instead of a 403.

## 5.111.0

### Minor Changes

- 6c93ad5: Add `documents.getLink(documentId)` (a short-lived address of a private dispute evidence photo that an image view can load without a sign-in header) and the `DocumentLink` type.
- cfa623f: Add `listings.removeImage(listingId, imageId)` and `listings.reorderImages(listingId, imageIds)` for the photos of a saved piece, with the `ListingImageOrder` type. `listings.getById` and `get` now return `ListingWithImages`, which adds optional `views_7d` and `saves_7d` for the seller and the shop's team.
- 436ab05: Add the request threads of a restock quote request: `wholesale.listRequestThreads`, `getRequestThread`, `listRequestMessages`, `sendRequestMessage` (with an idempotency key, and `bale_id` to ask about a bale) and `markRequestThreadRead`, for the buyer or, with `wholesale_store_id`, for a wholesale store, with the `QuoteThread*` types. A thread's lines carry quote cards (`quote`), system lines (`event_type`, `event_payload`) and bale cards. `BaleQuoteRequest` gains `seen_by`, `last_activity_at`, `last_line` and `unread_count`; `BaleQuoteRequestDetail` gains `events` and a thread, last line and unread count per wholesaler; each quote's store carries `sti_score` and `county`; `StoreBaleQuoteRequest` gains `thread_id`, `last_activity_at`, `last_line` and `unread_count`; `BuyerThreadPage` gains `restock`.
- 03e3246: Add `listings.getSoldPrices({ category_id, condition?, days? })` (what similar pieces sold for: `low`, `median`, `high` and `sample_size`) and the `SoldPrices` and `SoldPricesParams` types.

## 5.110.0

### Minor Changes

- e8dbff2: Add `logistics.listPickupPoints({ market, city, lat?, lng?, limit? })` (public) and the `PickupPoint`, `ListPickupPointsParams` and `PickupPointsResponse` types.

## 5.109.0

### Minor Changes

- 0ce8bff: Add `listings.getDeals(params?)` (pieces whose price fell in the last 14 days, with `was_price`, `drop_percent` and `dropped_at`) and the `Deal`, `DealsPage` and `DealsParams` types. `WishlistListing` gains `price_at_save`, `current_price`, `drop_percent` and `sold`.
- 7352116: Add `listings.recordView`, `listings.getRecentlyViewed` and `listings.clearRecentlyViewed`, with `RecentlyViewedItem`, `RecentlyViewedList` and `RecordViewResult`. Every answer carries `mode` (`server` or `device`): in `device` mode the server stores nothing and the app keeps the row on the device.
- 31c988d: `reviews.list(storeId, params)` takes filters (`rating`, `with_photos`, `topic: 'fit' | 'delivery'`) as well as a page number, and its answer carries `filter_counts` and `filtered_total`. Each `Review` carries `photos` and `topics`. `CreateReviewInput` takes `photos` (up to 5 URLs from `POST /listings/uploads`); a photo that is not the buyer's upload is `400 invalid_photo`.
- db26793: Add `search.savedSearches.list`, `create`, `update` and `remove`: a signed-in buyer's saved searches (words, filters, alerts on or off, the count of pieces listed since the search was opened). `create` answers `already_saved` for the same words and filters. `404 market_not_found` and `409 saved_search_limit` (30 per market) are the new errors.
- 29b5b81: Add `stores.getSections(storeId)` and `stores.getSection(storeId, key, page?)`: a shop's items in sections from the category tree (`new`, then its categories, biggest first), with the `StoreSection`, `StoreSections`, `StoreSectionCategory` and `StoreSectionPage` types.

## 5.108.0

### Minor Changes

- 310edb0: Add `stores.getAuditLog` and `wholesale.getAuditLog` cursor paging (`cursor`, `limit`, `next_cursor`) with `actor_id` and `action` filters, `getAuditActions` for the kinds of change in a shop's log, `stores.getRecentCategories` for the category picker's recent row, `subcategory_count` on category tree nodes, and the typed brand and model contract on listing `attributes`. `SearchResult` documents `market_code` and `market_orderable`.

## 5.107.0

### Minor Changes

- 32b5fe7: Wholesale store settings and the shop history: `stores.getShopHistory` (was the account on a team, the team it last left, the shops it closed), and `wholesale.getAway`, `setAway` and `returnFromAway` (away mode: a store that is away takes no new bale orders, 409 `store_away`), `wholesale.uploadLogo`, and import origins as ISO 3166-1 codes with one shared list and name map (`ORIGIN_COUNTRIES`, `originName`, `originNames`, `readOrigins`, `originOptions`, `isOriginCode`, `MAX_ORIGINS`). `WholesaleStore.origins` and `SaveWholesaleStoreInput.origins` are codes; an unknown code answers 400 `invalid_origin`. The leave routes are documented with their error codes.

## 5.106.0

### Minor Changes

- b560f4d: Add `push.registerDevice`, `push.unregisterDevice` and `push.reply` (phone pushes and Reply from a notification), `app.updatePolicy` (minimum and latest app version, store URL and message per app and platform), and safe offline writes: `RequestOptions.idempotencyKey` and `ifMatch`, `createIdempotencyKey()`, `UpdateListingInput.base_updated_at`, and the guards `isIdempotencyKeyReused`, `isIdempotencyInProgress` and `isStaleListingEdit`.

## 5.105.0

### Minor Changes

- ed239bd: Add `auth.passkeys` (registrationOptions, register, authenticationOptions, authenticate, list, rename, remove) for signing in with a passkey as the first factor, `auth.devices` (list, enableBiometricUnlock, disableBiometricUnlock) for biometric unlock records, and `passkey_first_factor` on `AuthCapabilities`.

## 5.104.0

### Minor Changes

- 6b437a8: An account may have no market. `auth.setMarket(code)` (`PATCH /auth/me/market`) sets it while no verified phone has decided it, and rejects with `409 market_locked` afterwards or `422 market_unresolved` for a code the registry does not know. `UserProfile.market_code` is the stored market (null until set) and `UserProfile.market_locked` says a verified phone has decided it. `isMarketUnresolved(error)` and `isMarketLocked(error)` recognise the two errors, so an app can show its market chooser on `market_unresolved` and retry. `EmailRegisterInput.market` is optional on the server too: with none, sign-up succeeds and the account has no market.

## 5.103.0

### Minor Changes

- eecbc88: `auth.register` with an email takes the market the sign-up page resolved: `EmailRegisterInput.market` (a market code such as `"KE"`, one of the codes `GET /markets` returns). The server never picks a market for an account: a missing or unknown code is refused with `422 market_unresolved` (`EmailRegisterMarketRefusal`) and no account is created. The field is optional in the type so existing callers still compile, but a server that has the change refuses a register without it. A verified phone number later replaces the sign-up market with the number's own.

## 5.102.0

### Minor Changes

- 452970b: Say whether a market takes orders yet. `Listing.market_code` and `Listing.market_orderable` are on every listing read (detail, feed, trending, for-you, similar, a shop's listings), and `Store.market_orderable` is on `stores.getBySlug`: `false` when the market is not active in the market registry, so a client can show "not orderable here yet" and not offer Add to cart or Buy now. The server also refuses: `cart.addLine` rejects with 409 `market_not_active` (or 422 `market_unresolved`). Both fields are absent from a server that predates them; treat absent as orderable, the server still refuses.

## 5.101.0

### Minor Changes

- ecbab8c: A waiting list for a market that is not open yet. `markets.joinWaitlist({ market_code, email | phone, consent_version })` (`POST /listings/market-waitlist`, public, limited per client) answers `{ status: 'added' | 'already_on_list' }`; `markets.joinWaitlistAsAccount({ market_code, consent_version, via? })` (`POST /listings/market-waitlist/me`) uses the signed-in account's verified contact; `markets.leaveWaitlist(token)` (`POST /listings/market-waitlist/unsubscribe`) is for the link in a message. Refusals: `market_not_found` (404), `market_open` (409), `invalid_phone` and `invalid_input` (400), `no_verified_contact` (409), `rate_limited` (429), `waitlist_unavailable` (503) and `invalid_token` (400). New `MARKET_WAITLIST_CONSENT_VERSION` and types `JoinMarketWaitlistInput`, `JoinMarketWaitlistAsAccountInput`, `MarketWaitlistResult`, `MarketWaitlistErrorCode`, `MarketWaitlistCount`. `admin.marketWaitlistCounts()` (`GET /admin/market-waitlist`, `admin:read`) answers `{ data: MarketWaitlistCount[] }`: counts per market, never a contact. Adopt it after the server that has these routes is deployed.

## 5.100.0

### Minor Changes

- 9607aac: The market on the account and on shops. `UserProfile.market_code: string | null` is the market of the account's verified phone (null until a phone is verified). `Store.market_code` (so also on each row of `stores.getMyStores`, `StoreMembershipFields` rows being `Store & StoreMembershipFields`), `MyShop.market_code`, `MyWholesaleStore.market_code` and `WholesaleStore.market_code` carry the market a shop trades in, as a code from `markets.list`. Adopt it after the server that sends it is deployed; until then the field is absent at runtime.

## 5.99.0

### Minor Changes

- a96a3b1: `stores.bulkUpdateListings` can reprice by a percent: `percent` (whole, -90 to 100, not 0; not with `price` or `status`) and `round_to` (one of the market's rounding steps, default 1). Each `BulkUpdateListingResult` has `old_price` and `new_price`, and `BulkUpdateListingsResult` has `skipped`, `percent`, `round_to` and `floor` (the market's lowest live price). A piece that cannot be repriced is skipped, not clamped, with `under_floor`, `over_maximum`, `unpriced`, `unchanged`, `use_variants`, `listing_immutable` or `not_found`. `ui-request: bulk-percent`

## 5.98.0

### Minor Changes

- 138ab65: A wholesale depot has opening hours. `AddDepotInput.opening_hours` and `wholesale.updateDepot(id, { region_id?, opening_hours? })` (the new `UpdateDepotInput`: a field left out stays as it is, `null` clears it) take a week of `DayHours` (`{ open, close }`, 24-hour `HH:MM`, a day left out is closed), and `WholesaleDepot` and `DepotRegion` return `opening_hours` (`WeeklyHours`, every day present, closed days `null`) and `opening_hours_text` (`Mon-Sat 7:00-19:00`), both `null` when the depot has not said. New types: `Weekday`, `DayHours`, `WeeklyHours`, `UpdateDepotInput`. `updateDepot`'s `region_id` is now optional. `ui-request: depot-opening-hours`
- bea1833: New `stores.getSectionCounts(kind, storeId)` (`GET /listings/shops/:kind/:storeId/counts`): what waits in each section of one shop in a single call, for an All sections hub and a dock. Answers `SectionCounts`: `orders` (`to_handle` and `by_holder` for shop, courier, buyer and mitumba), `unread_threads`, `drafts`, `quotes_to_answer`, `collections_today` and `as_of`; each figure is `null` when the role may not open that section or it does not exist in that mode. The answer may be reused for 15 seconds. New types `SectionCounts` and `SectionHolder`. Adopt it after the server that serves the route is deployed.
- d58883d: Say why a session ended. When a device was signed out from another one, the token refresh is refused with `session_revoked` and the client throws `APIError` with `code: 'session_revoked'` (instead of `session_expired`), carrying `device`, `ended_at` and `ended_by_device` in `error.body`. `onAuthExpired` is now called with a `SessionEnded` argument when there is a reason and with none otherwise, so an existing handler keeps working. New type `SessionEnded` and `isSessionEnded(error)` to narrow a caught error. A device that signs itself out, a logout and any other refusal keep `session_expired`. Adopt it after the auth worker that sends `session_revoked` is deployed.
- 35b4986: One list for retail and wholesale shops. New `stores.getMyShops()` (`GET /listings/shops/mine`) answers `{ data: MyShop[] }`: retail shops first, then wholesale stores, each with `kind`, `my_role`, `my_permissions`, `is_owner`, `figures` and `review_status` (null for retail). `StoreMembershipFields` gains `kind: 'retail'` and `MyWholesaleStore` gains `kind: 'wholesale'`. New types `ShopKind` and `MyShop`. Adopt it after the server that sends `kind` is deployed.

## 5.97.0

### Minor Changes

- 0bf7063: Add `tags` to listings: `tags?: string[]` on `CreateListingInput`, `CreateDraftInput` and `UpdateListingInput` (up to 10, trimmed, lower-case, 30 characters each; on an edit they replace the piece's tags and `[]` clears them), `tags` on the listing detail and on `InventoryItem`, and `normalizeListingTags(values)` with `MAX_LISTING_TAGS` and `MAX_LISTING_TAG_LENGTH` to apply the same rules on a client. `ui-request: listing-tags`
- 128cf8d: Documents the `market_unresolved` (422) and `market_not_supported` (409) error codes. New types `MarketRefusalCode` and `MarketRefusal` (from `./types/markets`), `PhoneRegisterMarketRefusal` (auth), `OnboardingMarketRefusal` (onboarding), and `CheckoutRefusal` gains `{ error: MarketRefusalCode }`. Additive: no existing type changes. A server answers `market_unresolved` instead of assuming a market when it cannot tell which one a request belongs to.
- b6baacf: `stores.getMyStores` and `wholesale.myStores` rows carry `figures: ShopFigures`: `orders_to_handle`, `unread_threads`, `drafts`, `money_coming` (`MoneyComing[]`, one entry per currency in minor units), `quotes_to_answer` and `needs_attention`. Each figure is `null` when the caller's role in that shop may not open that section. New types `ShopFigures` and `MoneyComing`; `StoreMembershipFields` and `MyWholesaleStore` gain `figures`. Adopt it after the server that sends `figures` is deployed.

## 5.96.0

### Minor Changes

- b687a9a: Add `sdk.messages.listBuyerThreads({ filter, q, cursor, limit })` (`GET /notify/v2/inboxes/buyer/threads`): every thread of the signed-in buyer across all shops, one item per thread with its `shop`, newest activity first, with tab counts and the unread total, and the `ListBuyerThreadsParams`, `BuyerThreadItem`, `BuyerThreadShop` and `BuyerThreadPage` types. `ui-request: buyer-thread-list`

## 5.95.0

### Minor Changes

- b03e36e: Add `sdk.messages.listStoreThreads(storeId, { filter, q, cursor, limit })` (`GET /notify/v2/inboxes/stores/:storeId/threads`): every thread of a shop, one item per thread, newest activity first, with tab counts and the unread total, and the `ListStoreThreadsParams`, `StoreThreadFilter`, `StoreThreadItem`, `StoreThreadBuyer`, `StoreThreadCounts` and `StoreThreadPage` types. The buyer's `avatar_url` is now filled on conversation, thread and message reads. `ui-request: store-thread-list`

## 5.94.0

### Minor Changes

- 49ebf5b: Add `sdk.stores.savedReplies` with `list`, `create`, `update`, `remove`, `reorder` and `recordUse` for a shop's inbox saved replies (`GET`, `POST`, `PATCH`, `DELETE`, `PUT .../order`, `POST .../uses` under `/listings/stores/:storeId/saved-replies`), and the `SavedReply`, `SavedReplyInput` and `SavedReplyPlaceholder` types. `ui-request: saved-replies`

## 5.93.0

### Minor Changes

- d599cdc: The store team's view of one bale order (`wholesale.getBaleOrder`) has `payout` (its state, amount and release time), `depot` (the depot the bales leave from) and `tags` (what a parcel tag is printed from). The buyer's view does not carry them.
- a94d21f: `BaleQuoteRequest` has `declined` (wholesalers that declined), `cheapest_quote` (`BaleQuoteRequestCheapest`: the cheapest live quote with its store, filled on `wholesale.myQuoteRequests()`) and `image_url` (the bale's first photo, same list), each `null` where not known.
- 51fb673: `wholesale.myBales()` takes `sort` (`newest`, `views`, `orders`, `stock`, `price_asc`, `price_desc`), and each `MyBale` has `view_count` and `views_7d`.
- e2d04fe: Each category node (`categories.tree`, `categories.get`) has `default_package_size`: the package size a piece of that category usually has, so a form can preselect it.
- 275aadb: With `role: 'seller'`, each `OrderHistoryEntry` has `arrives_at`, `paid_out_at` and `refunded_at` (ISO times or `null`): the dates a board card notes.
- 2308697: Each `StoreBaleQuoteRequest` from `wholesale.quoteRequestsForStore()` has `others_asked`: how many other wholesalers the request went to (a count; they are never named).
- d91c26b: Each bale in `wholesale.restock()` has `fit` (`RestockFit`: the shop's own sold pieces in the matching category, `sold` and `median_days`, or `null`) and `place` (the wholesaler's depot and county, e.g. `Gikomba, Nairobi`, or `null`). `RestockList.data` is now `RestockBale[]`, which extends `BaleFeedItem`.
- 350685c: The shop's view of an order (`orders.getById`) has `payment` (how the buyer paid), `commission_rate`, `payout_to` (where the shop's payouts go, masked), `pickup_point` (where the parcel is handed over, with its opening hours) and `handed_over_at`, each `null` when not known.

## 5.92.0

### Minor Changes

- eaea3eb: `sdk.markets.fees(code)` (new types `MarketFeesResponse` and `MarketCommissionSchedule`): what a seller is charged in a market, from `GET /markets/:code/fees`. It returns the retail and bale commission (`rate_bps`, `fixed_minor`, `fixed_max_rate_bps`, `cap_minor`) and VAT in basis points and minor units, so a terms screen can state the fee without a constant of its own. Public; a market without a fee configuration rejects with a 404.

## 5.91.0

### Minor Changes

- 2e6eabf: `OnboardingState.payout_destination` (new type `OnboardingPayoutDestination`): where payouts go, the shop's default destination (or the one about to become it) as `{ method, method_name, label, state }` with a masked label, `state` `cooling_off` while it is not yet usable; `null` before one is added. Optional in the type so a build against an older backend still types.

## 5.90.0

### Minor Changes

- ec44f53: `OnboardingState.account.legal_name`: the legal name the owner gave (a wholesaler's own legal name, else the name on their first business), the name payouts must be registered in; `null` before one was given. Optional in the type so a build against an older backend still types.

## 5.89.0

### Minor Changes

- 0b2b668: `Market.agreement_versions` (new type `MarketAgreementVersions`): the current version of each agreement a person accepts in the market (`seller_terms`, `wholesale_terms`, `privacy`, `biometric_consent`), returned by `GET /markets`. Send them back as the agreement versions when opening a shop, applying as a wholesaler or starting an identity check. Optional in the type so a build against an older backend still types.

## 5.88.0

### Minor Changes

- 14ec67f: Each `MyBale` from `wholesale.myBales()` has `weight_kg_min` and `weight_kg_max`: the lightest and heaviest variant on sale, in kg (`null` when none is on sale). Read them instead of the deprecated `Bale.weight_kg`, and `grade_value_id` instead of `Bale.grade`; the deprecated fields stay through 5.x.

## 5.87.0

### Minor Changes

- 1595b6b: `wholesale.myBales()` returns `{ data, low_stock_threshold }`, and each bale (new type `MyBale`, a `Bale`) has `cover_image_url`, `order_count` (paid orders, finished or open), `open_order_count` and `low_stock` (on sale with at least 1 and at most `low_stock_threshold` available). New types `MyBale` and `MyBalesResult`. Public bale lists and the bale detail are unchanged.

## 5.86.0

### Minor Changes

- c39bc8d: Each `InventoryItem` from `stores.getInventory` has `views_7d` and `saves_7d`: how many times the piece was viewed and saved to a wishlist in the last 7 days (`0` when none).

## 5.85.0

### Minor Changes

- 71310e3: `stores.getInventory` takes `sort` (`recent` the default, `newest`, `price_asc`, `price_desc`, `name`; new type `InventorySort`), and each `InventoryItem` has `category_name` (the name of `category_id`) and `last_order_at` (when the newest paid order holding the piece was placed, or `null`). Without `sort` the order is unchanged.

## 5.84.0

### Minor Changes

- 995ef0a: New `stores.bulkUpdateListings(storeId, { listing_ids, status?, price? })`: change the status and/or price of up to 50 pieces in one request (`POST /listings/stores/:id/listings/bulk`). Each piece is decided on its own by the rules of `listings.update` and `listings.updateStatus`, so one refusal does not block the others; the result lists every piece in order with `ok`, the new `status` or an `error` code (new types `BulkUpdateListingsInput`, `BulkUpdateListingResult`, `BulkUpdateListingsResult`). Needs `store:listings.manage`.

## 5.83.0

### Minor Changes

- 3ca8869: New `onboarding.getHeldOrders(storeId, { limit?, cursor? })`: the orders behind a shop's pending payouts (`GET /listings/onboarding/stores/:id/held-orders`), newest first, paginated. Returns `{ store_id, kind, orders, next_cursor }`; each order has `order_id`, `kind`, `title`, `photo_url`, `buyer_first_name` (first name only), `delivered_at`, `amount_minor` and `currency` (new types `HeldOrder`, `HeldOrdersPage`, `HeldOrdersParams`). Needs an active member whose role grants `store:earnings.read`: `404` for anyone else who is not an active member, `403` without the permission. `onboarding.get` is unchanged.

## 5.82.0

### Minor Changes

- b7ae114: New `onboarding.getStoreChecklist(storeId)`: a member of a shop's team reads the shop's setup checklist (`GET /listings/onboarding/stores/:id/checklist`) and gets `{ store_id, kind, checklist }` (new type `StoreChecklist`). Statuses only. A step behind a permission the caller's role lacks is left out (`payout` needs `store:earnings.read`, `identity` needs `store:store.close`). `404` for anyone who is not an active member. `onboarding.get` is unchanged.

## 5.81.0

### Minor Changes

- b9e6637: A reviewer's note for each part of a wholesale application. `WholesaleApplication.review_part_notes` (optional, nullable) holds `{ note, saved_again }` for each of `business`, `store`, `depot`, `proof` and `agreement` the reviewer flagged; `saved_again` turns true when the seller saves that part again. New `admin.rejectWholesaleApplication(storeId, { reason?, part_notes? })` asks for changes with an overall reason, a note per part, or both (`rejectWholesaleStore` keeps working). New types `WholesaleReviewPart`, `WholesalePartNote` and `RejectWholesaleApplicationInput`.

## 5.80.0

### Minor Changes

- 23362ca: New `documents.delete(documentId)`: deletes a private document the signed-in user uploaded (`DELETE /listings/documents/:id`) and resolves `{ ok: true }`. It answers `404` for a document that is not the caller's, `409 document_locked` when a decision rests on it (dispute evidence already attached, a document on file for verification, a verification photo of an application that has been sent), and `503 documents_unavailable` when nothing could be removed.

## 5.79.0

### Minor Changes

- f2c7b34: `Market` (from `markets.list()`) has an optional `identity_documents` field: `{ id: IdentityDocumentType; label: string }[]`, the identity documents the market accepts in display order. `id` is the `document_type` to send when starting an identity check; `label` is display text (for example "National ID"). The new `MarketIdentityDocument` type is exported. Existing fields are unchanged.

## 5.78.0

### Minor Changes

- 7941e9c: `Market` (from `markets.list()`) has an optional `business_tax_id` field: `{ label: string; example: string; pattern: string }`, the market's name for a business's tax identifier (for example "KRA PIN"), a valid example, and a regular expression source it matches after trimming and upper-casing. The new `MarketBusinessTaxId` type is exported. Existing fields are unchanged.

## 5.77.0

### Minor Changes

- 7eaddcd: `OnboardingState` (from `onboarding.get()`) has two optional fields. `account` is `{ display_name: string | null; county: string | null }`, with `county` as a display name such as "Kisumu". `shop` is `{ kind: 'retail' | 'wholesale'; name: string; listing_count: number } | null`, the shop the caller owns and its active listings (retail) or active bales (wholesale). The new `OnboardingAccount` and `OnboardingShop` types are exported. Existing fields are unchanged.

## 5.76.0

### Minor Changes

- d51765b: `PayoutMethodType` and `AddPayoutDestinationInput` take `airtel_mobile`: Airtel Money, given as a phone number like M-Pesa. A market lists it among its methods only once it offers it, so a client that renders the list never meets it before then. A client that keeps a table keyed by `PayoutMethodType` needs an entry for it.

## 5.75.0

### Minor Changes

- 03363c1: `WholesaleApplication` now types the saved `store`, `depots` and `proof_document_ids`, which the listings API already returns from `onboarding.get()`, `saveWholesale` and `submitWholesale`. A client can reopen the store, depot and proof parts of an application in a new session. The type of `SaveWholesaleResult` gains the three fields too. Also repairs two doc comments on `NameCheck` and `PayoutNameCheckResult`.

## 5.74.0

### Minor Changes

- 6c7efca: Add `admin.listIdentityChecks()`, `admin.approveIdentityCheck()` and `admin.rejectIdentityCheck()` with the `AdminIdentityCheck`, `IdentityCheckListStatus`, `ApproveIdentityCheckInput` and `RejectIdentityCheckInput` types. `owner_legal_name` is added to `WholesaleApplication.business` (a new `business` field) and is required on `SaveWholesaleInput.business`. `documents.upload()` accepts an identity check id as `subjectId` for `identity_document`.

## 5.73.0

### Minor Changes

- c0d8b72: Add `onboarding.checkPayoutName()` for `POST /listings/onboarding/payout-name-check` and `identity.name_check` on `OnboardingState`, with the `NameCheck`, `NameCheckStatus`, `NameCheckSource`, `PayoutNameCheckStatus` and `PayoutNameCheckResult` types.

## 5.72.0

### Minor Changes

- 0485087: - `auth.sendPhoneCode(phone)` and `auth.confirmPhoneCode(phone, code)`: verify a phone number with an SMS code.
  - `auth.sendStepUpSms()` and `auth.verifyStepUpSms(code)`: step up with an SMS code. The returned session is stored the way `login` stores it.
  - `UserProfile.phone_verified_at` and `UserProfile.email_verified_at`; `AuthCapabilities.phone_signup_enabled`.
  - New `onboarding` module: `get`, `saveDraft`, `discardDraft`, `checkSlug`, `openRetailShop` (sends the `idempotencyKey` option as the `Idempotency-Key` header), `saveWholesale` and `submitWholesale`. `openRetailShop` and `saveWholesale` refresh the session when the response has `refresh_required`.
  - New `identity` module: `start`, `latest` (`null` when there is no check) and `submitManual`.
  - `WholesaleStore.review_status` and `WholesaleStore.review_note`.
  - New types: `OnboardingState`, `ChecklistItem`, `WholesaleApplication`, `IdentityCheck`, `OpenRetailShopInput`, `SaveWholesaleInput`, `StartIdentityCheckInput`.

## 5.71.0

### Minor Changes

- c1c0d56: - `stores.uploadShareCard(storeId, file, fingerprint)`: upload a store share card (1200 x 630 PNG or JPEG).
  - `StoreMembershipFields.share_card`: the `StoreShareCardState` of each shop from `getMyStores`.

## 5.70.0

### Minor Changes

- 6872ef8: - `WholesalePlacements.nav_entry`: whether the Bales menu entry and the bale cart icon are shown. `home_entry` now covers the Home "Buy in bulk" entry only.

## 5.69.0

### Minor Changes

- 779ee9d: - `wholesale.baleCart`, `addToBaleCart`, `changeBaleCartQuantity` and `removeFromBaleCart` for `/listings/bale-cart`, and `wholesale.createBaleCheckout`, `baleCheckout` and `cancelBaleCheckout` for `/listings/bale-checkouts`.
  - A checkout of bale orders is paid with one payment session whose source is `{ type: 'checkout', id }`.
  - `BaleOrder.checkout_id`: the checkout an order was placed in, or null.
  - Types: `BaleCart`, `BaleCartGroup`, `BaleCartLine`, `BaleCartProblem`, `AddToBaleCartInput`, `AddedBaleCartLine`, `CreateBaleCheckoutInput`, `BaleCheckoutLineInput`, `CreatedBaleCheckout`, `BaleCheckout`, `BaleCheckoutOrder`, `BaleCheckoutStatus`, `BaleCheckoutMoney`.

## 5.68.0

### Minor Changes

- 35bc1f3: - `wholesale.requestQuotes`, `myQuoteRequests`, `quoteRequest`, `cancelQuoteRequest` and `acceptQuote` (buyer), and `quoteRequestsForStore`, `sendQuote` and `declineQuoteRequest` (wholesale store team), for `/listings/bale-requests`, `/listings/bale-quotes/:id/accept` and `/listings/wholesale/requests`.
  - `acceptQuote` answers `BaleQuoteTerms` and places no order; `CreateBaleOrderInput` gains `quote_id` to place the order from a quote.
  - Types: `BaleQuoteRequest`, `BaleQuoteRequestDetail`, `BaleQuote`, `BaleQuoteForBuyer`, `BaleQuoteTerms`, `StoreBaleQuoteRequest`, `CreateBaleQuoteRequestInput`, `SendBaleQuoteInput`, `StoreBaleQuoteRequestsParams` and their status unions.

## 5.67.0

### Minor Changes

- df84070: - `SearchWholesaleHit` (the cards of `SearchResponse.wholesale` and `SearchResponse.wholesale_strip`) gains an optional `landed?: BaleLandedPrice | null`: the delivered price per kg to the signed-in caller's default address county, null when it is not known.

## 5.66.0

### Minor Changes

- 63bb452: - New type `BaleLandedPrice` (`{ per_kg_kes, freight_kes, county_name }`): the delivered price per kg of a bale or variant to the signed-in caller's default address county.
  - `Bale` (and so `BaleDetail`, `BaleFeedItem` and the `RestockList` entries) and `BaleVariant` gain `landed: BaleLandedPrice | null`. `WholesaleForYou.bales` is now `WholesaleForYouBale[]` (a search card plus `landed`).
  - The wholesale feed query's `sort` accepts `'landed'`: cheapest delivered price per kg first among the newest 100 bales where the caller's county is known, otherwise the newest first.

## 5.65.0

### Minor Changes

- 36fde8b: - `BaleOrder` gains `delivery: BaleOrderDelivery | null` (`{ quote_id, carrier, tier: 'counter' | 'api', method, band, per_bale_kes, freight_kes, hub, address }`) and `parcel: BaleOrderParcel | null` (`{ id, status, carrier, carrier_name, waybill_number, tracking_number, tracking_url, tracking_website }`). Store views also carry `parcel_step?: BaleParcelStep | null` (`'handover' | 'ready' | 'wait'`) and `freight_reimbursement_kes?: number`. `freight_kes` and `amount_due_kes` were already typed.
  - `CreateBaleOrderInput` gains `delivery_quote_id?` and `address_id?` (both required for `fulfillment: 'courier'`, not allowed for `'pickup'`). `CreatedBaleOrder` gains `freight_kes: number | null`. Errors of `wholesale.createBaleOrder`: `400 delivery_required | delivery_not_allowed`, `404 address_not_found`, `422 bale_quote_invalid`, `409 bale_quote_expired | bale_quote_claimed | delivery_unavailable`, `503 delivery_unavailable`.
  - New types `BaleOrderDelivery`, `BaleOrderParcel`, `BaleOrderParcelStatus`, `BaleParcelStep`.

## 5.64.0

### Minor Changes

- d7766c8: - WholesaleDepot.region_id: string | null and `AddDepotInput.region_id?: string | null`: the county a depot dispatches from, a region id from `markets.regions('KE')`. New `wholesale.updateDepot(id, { region_id })` (`PATCH /listings/wholesale/store/depots/:id`; `null` clears it). `addDepot` and `updateDepot` answer `{ id, region_id }` (type `DepotRegion`). Errors: `400 invalid_region`, `400 invalid_input`, `404 depot_not_found`.
  - `wholesale.quoteBaleDelivery(input)` (`POST /logistics/bale-quotes`, authenticated): prices delivery of `qty` bales (1 to 20) of a variant to `address_id` or `destination`. Answers `{ options, band, pieces, weight_kg }` with `BaleDeliveryOption` entries `{ quote_id, carrier, carrier_name, method, per_bale, total, eta_days?, expires_at, hub? }`, money as `{ currency, minor_units }`; or `{ options: [], reason: 'not_served' | 'too_heavy', pieces, weight_kg }`. Errors: `400 invalid_input`, `404 bale_not_found | variant_not_found | address_not_found`, `409 origin_not_set | bale_weight_invalid`. New types `BaleDeliveryQuoteInput`, `BaleDeliveryQuotes`, `BaleDeliveryOption`, `BaleDeliveryDestination`, `BaleFreightBand`.

## 5.63.0

### Minor Changes

- 09de5ef: - `wholesale.forYou()` (`GET /listings/wholesale/for-you`, authenticated): `{ show, reasons, bales }`. `reasons` is a list of `'business_buyer' | 'bale_orders' | 'seller' | 'similar_purchases' | 'follows_wholesaler'`; `bales` holds up to 8 `SearchWholesaleHit` cards. Errors: `401 unauthorized`. New types `WholesaleForYou` and `WholesaleForYouReason`.
  - `WholesalePlacements.home_intent: boolean` (`GET /listings/wholesale/placements`).

## 5.62.0

### Minor Changes

- 4aee520: Add the category strip of bales to search.

  - `SearchResponse.wholesale_strip` (`GET /search`): `{ category_id, bales, placement: 'search_category' } | null`, optional. `bales` holds up to 8 `SearchWholesaleHit` cards. Present on the first page of a query with no bulk words that `understood.category` resolves to a retail category; null otherwise. New type `SearchWholesaleStrip`.
  - `WholesalePlacements.search_category: boolean` (`GET /listings/wholesale/placements`).

## 5.61.0

### Minor Changes

- 8da0ac0: Add the matched colour to VAZI outfit items.

  - `VAZIOutfitItem` (`GET /vazi/feed`, `GET /vazi/complete/:listing_id`) and `VAZIOutfitDetailItem` (`GET /vazi/outfits/:id`) gain optional `matched_colour: string | null` and `matched_colour_name: string | null`.
  - `matched_colour` is the palette colour the piece matched the outfit on, as a lower-case hex (`#rrggbb`), or `null`.
  - `matched_colour_name` is the listing's label for that colour when it has a photo in it; the item's `imageUrl` / `image_url` is then that photo. Otherwise it is `null` and the image is the cover photo.
  - Both fields are absent from responses that predate them.

## 5.60.0

### Minor Changes

- 7929eba: Add admin picture upload methods.

  - `admin.uploadCategoryPicture(categoryId, file)` (`POST /admin/categories/:id/picture`) and `admin.uploadCollectionPicture(id, file)` (`POST /admin/collections/:id/picture`). Each takes a `Blob` sent as multipart/form-data field `file` (WebP, JPEG or PNG, at most 2 MB), needs `categories:manage` and returns the updated `AdminCategory` / `AdminCollection` with its new `image_url`.
  - Errors: `400` `file_required`, `empty_file`, `invalid_image`, `image_too_large`; `404` `not_found`; `503` `storage_unavailable`.

## 5.59.0

### Minor Changes

- 9a233bc: Deprecate `pay.initMpesa`, `pay.initiateStk` and `pay.initPaystack` in favour of a Mitumba Pay session for the order (`MitumbaPay.createCheckoutSession` with `source: { type: 'order', id }`, then `openMitumbaPay`). The methods keep their routes, inputs and responses.

## 5.58.0

### Minor Changes

- b79804a: Add category suggestions, listing moderation with variants, seller's choice notes and search console methods.

  - `listings.suggestCategory(input)` (`POST /listings/category-suggestions`) and `listings.categorySuggestions(storeId)` (`GET /listings/category-suggestions`).
  - `admin.listCategorySuggestions(status?)` and `admin.decideCategorySuggestion(id, input)`.
  - `admin.getModerationListing(id)` (`GET /admin/listings/:id`) and `admin.removeOptionValuePhoto(listingId, valueId, reason)`.
  - `admin.listSearchSynonyms()`, `saveSearchSynonym(input)`, `deleteSearchSynonym(term)`, `getSearchRanking()`, `saveSearchRanking(weights)` and `getSearchReport(days?)`.
  - `orders.recordSent(orderId, itemId, note)` (`PUT /orders/:id/items/:itemId/sent`).
  - Types: `CategorySuggestionStatus`, `CategorySuggestion`, `AdminCategorySuggestion`, `SuggestCategoryInput`, `DecideCategorySuggestionInput`, `ModerationListing`, `SearchSynonym`, `SearchRankingWeights`, `SearchRanking`, `SearchReport`, `SearchReportQuery`, `RecordSentResult`.
  - `OrderItem` gains `sent_note: string | null`, and on the shop's view `id` and `sellers_choice`.

## 5.57.0

### Minor Changes

- 27e4df5: Operator alerts on linked devices: `opsCompanion.listAlerts`, `getAlert`, `markAlertSeen`, `getAlertPreferences` and `updateAlertPreferences` for a device, and `listAlertHistory`, `markAlertSeenInConsole`, `getConsoleAlertPreferences` and `updateConsoleAlertPreferences` for an operator session. `linkDevice` and `updateDevice` accept the device's `push_token`.

## 5.56.0

### Minor Changes

- 3f47273: - Bale orders say until when they can be paid: `CreatedBaleOrder.pay_by`, `BaleOrder.pay_by` and `BaleOrder.hold_ended`.
  - `PlatformSettingGroup` gains `Wholesale`.

## 5.55.0

### Minor Changes

- bfc21ad: Where bales are found:
  - `wholesale.placements`, `buyerProfile`, `saveBuyerProfile` and `restock`.
  - `SearchResponse.wholesale`: bales for a query with bulk words.
  - `BALE_BUYER_PROFILE_FROM_KES`: the bale order total that needs a business buyer profile. `createBaleOrder` answers `409 buyer_profile_required` without one.

## 5.54.0

### Minor Changes

- f372f5b: Bales on the category catalogue:
  - New methods: `wholesale.baleCategories`, `baleCategoryAttributes`, `setBaleVariants`, `updateBaleVariants`, `uploadBaleOptionValueImage` and `removeBaleOptionValueImage`.
  - `createBale` takes `NewBaleInput`: a category, attributes, options and variants. The earlier shape is kept as the deprecated `LegacyCreateBaleInput`.
  - `updateBale` takes `UpdateBaleInput`.
  - `Bale` and `BaleDetail` carry the category, contents, flaws, what's included, arrival, depot, availability, price per kg, options, variants and a details table.
  - `wholesaleFeed` filters by attribute, weight and price, and sorts.
  - Bale orders name a `variant_id` and return the frozen `variant`.
  - The earlier `Bale` fields are deprecated. `grade` and `weight_kg` can now be null.

## 5.53.0

### Minor Changes

- a0970da: Device linking for operators: `opsCompanion.startLink`, `verifyLinkEmail`, `renewLink`, `waitForLink`, `cancelLink`, `listDevices`, `unlinkDevice`, `linkDevice`, `refreshNonce`, `refresh`, `me`, `updateDevice`, `signOut`, with `opsCompanionMessages` and `normaliseOpsCode`. IAM passkey step-up: `iam.stepUpPasskeyStart` and `iam.stepUpPasskeyFinish`.

## 5.52.0

### Minor Changes

- cba821d: Pop-up alerts: `notifications.listFlashes(surface)` and `notifications.resolveFlash(id, { answer, surface })`. App approval (2FA method `app`): `appApproval.start`, `wait`, `pending`, `answer`, `listDevices`, `registerDevice`, `removeDevice`, `removeThisDevice`, `enable`, and `approverMessages` for what a device signs. `TWO_FACTOR_METHOD_TYPES` gains `app`; `AdminAuthStrength` gains `app_approval`. Admin service updates: `listServiceUpdates`, `createServiceUpdate`, `testServiceUpdate`, `approveServiceUpdate`, `rejectServiceUpdate`, `endServiceUpdate`.

## 5.51.0

### Minor Changes

- 70ad245: Collections: `search.collections({ featured | category })` and `search.collection(slug, { ignore, sort, page, page_size })` with the `Collection`, `CollectionPage`, `CollectionChip` and `CollectionFilters` types. `SearchResponse.collections` and the `collection` suggestion kind. Feed listings carry `swatches` and `more_swatches`. Admin: `listCollections`, `createCollection`, `updateCollection`, `orderCollections`, `retireCollection`, `restoreCollection`.

## 5.50.0

### Minor Changes

- 44e1038: Search that understands the query: `search.query` returns `SearchResponse` with `understood`, `corrected`, `relaxed`, `facets` and `search_id`, takes `size`, `ignore` and `exact`, and `q` is optional with filters. Results carry `swatches` and the matching variant (`match`). New: `search.suggest`, `search.click` and `understoodChips`.

## 5.49.0

### Minor Changes

- fc05b11: Buying variants: `cart.addLine`, `changeLine` and `removeLine`, with the variant's price, minimum, status and options on cart lines (`cartLineAvailability` reads a line whose variant is not on sale as `unavailable`). Order lines and reviews carry the options bought. Size charts on listings, and `listings.getSizeChartTemplate`. Variant picker helpers: `variantForSelection`, `valueState`, `initialSelection`, `firstUnchosenOption`, `selectionFromParams`, `selectionToParams` and `linkSlug`.

## 5.48.0

### Minor Changes

- fe34589: Variant editor: `listings.setVariants`, `updateVariants`, `uploadOptionValuePhoto` and `duplicate`, with `SetVariantsInput`, `UpdateVariantsInput` and `ListingVariants`. Listings gain `measurements`, `flaws`, `flaw_photo_position` and `includes` on read and on create and edit. Inventory items list their `variants`. `mustUseVariants` recognises the `409 use_variants` refusal.

## 5.47.0

### Minor Changes

- 1ceaa5b: Listing variants (read side): `Listing.options`, `variants` and `price_range` on the detail read (`ListingOption`, `ListingVariant`); `CartItem.variant_id`; checkout refusals `variant_unavailable` and `below_minimum`, and `variant_id` on `listing_unavailable` lines.

## 5.46.0

### Minor Changes

- 3d80d05: Category attributes:
  - `listings.getCategoryAttributes(slug, { audience })`.
  - `attributes` and `size_system_id` on listing inputs.
  - `details`, `attributes` and `size_system` on `Listing`.
  - `attributes` filters on feed and search params.
  - Console methods: `admin.getAttributeCatalogue`, `getTypedAttributeValues`, `createAttribute`, `addAttributeValue`, `updateAttributeValue`, `setCategoryAttribute`, `removeCategoryAttribute` and `addSize`.
  - Helpers: `attributeChoices`, `sizeSystemsFor`, `missingRequiredAttributes` and `attributeFilterParam`.

## 5.45.0

### Minor Changes

- 0da3b5e: Category tree: `listings.getCategoryTree()`, `listings.getCategory(slug)`, and the console's `admin.getCategoryTree`, `createCategory`, `updateCategory`, `moveCategory`, `retireCategory` and `restoreCategory`. `audience` on listings, listing inputs, feed and search params (`AUDIENCES`, `Audience`). Helpers `categoryLeaves`, `searchCategoryLeaves`, `findCategory`, `flattenCategoryTree`, `audienceTabCount`, `AUDIENCE_LABELS`, `AUDIENCE_TABS`, `LISTING_AUDIENCES`. Adds the `categories:manage` admin permission.

## 5.44.0

### Minor Changes

- 687260c: `wholesale.getEarnings`: the wholesale store's bale payouts with where each stands, and totals (`WholesaleEarnings`, `BalePayout`, `BalePayoutState`).

## 5.43.0

### Minor Changes

- e07b87e: Wholesale teams: `wholesale.myStores`, members, invitations, leaving and the audit log for a wholesale store, `forWholesaleStore` to name the store a request is about, store proceeds on `BaleOrder` for the store's team, `BaleOrderAction`, and the store kind on received invitations and on accepting one.

## 5.42.0

### Minor Changes

- 8738f19: `StoreAnalytics` gains `views` and `totals.conversion`, and documents its buckets and that money is the shop's proceeds.

## 5.41.0

### Minor Changes

- 3dcbef6: `Store` gains optional `policies: StorePolicies | null` on `getBySlug`: the shop's delivery days and areas, returns and exchanges, reply time and opening days, or null when it has set none. New export: `StorePolicies`.

## 5.40.0

### Minor Changes

- 4074c29: Shop replies to reviews.

  - `reviews.reply(storeId, reviewId, body)` writes the shop's one public reply to a review, or edits it within 24 hours of first writing it (`409 reply_locked` after). It returns `ReviewReply`.
  - `Review` gains optional `reply: ReviewReply | null`, which is shown as the shop's name.
  - `admin.removeReviewReply(reviewId, reason)` and `admin.reinstateReviewReply(reviewId)` moderate replies.
  - New export: `ReviewReply`.

## 5.39.0

### Minor Changes

- 2ba5ca0: `CheckoutRefusal` gains `{ error: 'store_away', stores: [{ store_id, reason, until }] }`: a shop in the cart is away, or paused after cancellations. `checkoutRefusal` returns it.

## 5.38.0

### Minor Changes

- b4f8e39: Away mode, and shops that take no orders.

  - `stores.getAway(storeId)`, `stores.setAway(storeId, until)` and `stores.returnFromAway(storeId)` read, set and clear a shop's away state (`StoreAway`). Going away needs no open orders (`409 store_has_open_orders`, `body.open_orders`) and a return date at most 30 days ahead (`400 invalid_away_date`). The shop comes back by itself on that date.
  - `Store` gains optional `accepting_orders`, `away_until` and `paused_until`. `Listing` gains optional `store_accepting_orders`, `store_away_until` and `store_paused_until`. `CartItem` gains optional `store_accepting_orders`, `store_away_until` and `store_paused_until`.
  - `CartLineAvailability` gains `shop_away`: the line is on sale, but its shop is away or paused. `cartLineAvailability` returns it, and `partitionCart` treats such a line as unavailable.
  - Adding to the cart and checkout answer `409 store_away` or `store_paused` for such a shop. `shopsNotTakingOrders(error)` reads which shops, why, and until when.
  - New exports: `StoreAway`, `shopsNotTakingOrders`, `ShopNotTakingOrders`.

## 5.37.0

### Minor Changes

- 46588f7: Operators read a shop's team and audit log.

  - `admin.getShopTeam(storeId, { page? })` calls `GET /admin/stores/:storeId/team` (`admin:read`) and returns `AdminShopTeam`: the shop's active members and one page of its audit log, 50 entries newest first, with each entry's recorded `detail`. Closed shops are included. `404 not_found` for no such shop.
  - New exports: `AdminShopTeam`, `AdminShopMember`, `AdminShopAuditEntry`.

## 5.36.0

### Minor Changes

- caf98cd: Listing drafts, package size and the shop inventory.

  - `listings.create` takes `status: 'draft'` (a title of 1+ characters, price optional), `stock_quantity` and `package_size`. `CreateListingInput` is now `PublishedListingInput | DraftListingInput`.
  - `listings.update` takes `stock_quantity` and `package_size`. `UpdateListingInput` is its own interface and no longer includes `store_id`.
  - `listings.updateStatus(id, 'active')` publishes a draft; a draft that is not ready answers 422 `not_ready`. `notReadyToPublish(error)` tells it apart.
  - `Listing` gains optional `stock_quantity`, `package_size` and `package_source`.
  - `stores.getInventory(storeId, { status?, q?, page? })` returns `InventoryPage`: the team's stock in every status, with counts per status.
  - New exports: `PACKAGE_SIZES`, `PackageSize`, `PackageSource`, `InventoryItem`, `InventoryParams`, `InventoryPage`, `PublishedListingInput`, `DraftListingInput`.

## 5.35.0

### Minor Changes

- 8c4762b: `sdk.stores.getVerification(storeId)` and `sdk.stores.submitVerification(storeId, documentId)` read and submit the shop owner's identity verification. New types: `SellerVerification`, `SellerVerificationStatus` and the `SELLER_VERIFICATION_STATUSES` constant. `AdminVerificationItem` gains `verification_submitted_at`, `verification_decided_at` and `verification_note`. `admin.rejectVerification` now requires `reason`. `StoreSettings.id_document_url` is read-only through `updateSettings`.

## 5.34.0

### Minor Changes

- 2d97e93: `sdk.notifications` can read and change notification preferences: `getPreferences`, `updatePreferences` (category × channel cells, `null` to reset), `updatePreferenceSettings` (quiet hours and muted pop-ups) and `setMarketingConsent`. New types: `NotificationPreferences`, `NotificationPreferenceCategory`, `NotificationChannel`, `QuietHours`, `MutableFlashKind`, `PreferenceCellChange`, `PreferenceSettingsChange` and `MarketingConsentChange`.
- dc31961: `sdk.documents` uploads and reads private documents: `upload({ file, purpose, subjectId })` returns a `PrivateDocument` with an id (`doc_…`), and `get(documentId)` returns the file. `sdk.admin.getDocument(documentId)` reads one as an operator. `isDocumentId(value)` tells a document id from a URL. `RaiseDisputeInput` and `RespondDisputeInput` gain `evidence_documents`; `SaveWholesaleStoreInput` and `AdminWholesalePendingStore` gain `verification_photos`. New types: `DocumentPurpose`, `UploadDocumentInput`, `PrivateDocument`, and the `DOCUMENT_PURPOSES` constant.

## 5.33.0

### Minor Changes

- 8212151: Shop teams and shop limits.

  - `sdk.stores.getMyStores()` now returns each shop the caller works in, owned or joined, with `my_role`, `my_permissions`, `is_owner` and `listing_count`.
  - Team: `getMembers`, `changeMemberRole`, `removeMember`, `leave`, `invite`, `getInvitations`, `revokeInvitation`, `getReceivedInvitations`, `acceptInvitation`, `declineInvitation`, `getAuditLog`.
  - Shop limit: `getStoreLimit`, `requestStoreLimit`; for operators, `sdk.admin.listShopLimitRequests` and `sdk.admin.decideShopLimitRequest`.
  - New types: `StoreRole`, `StorePermission`, `StoreMember`, `StoreInvitation`, `ReceivedStoreInvitation`, `StoreAuditPage`, `StoreLimitState`, `AdminShopLimitRequest`, and their inputs and results.

## 5.32.0

### Minor Changes

- fe46c87: Admin refunds.

  - `sdk.admin.listRefunds({ status?, page? })` (`GET /admin/refunds`): refunds owed to buyers, with the masked recipient once sent and, while pending, what blocks sending.
  - `sdk.admin.sendRefund(id)` (`POST /admin/refunds/:id/send`): send a pending refund to the number that paid.
  - New types: `AdminRefundItem`, `AdminRefundStatus`, `AdminRefundReason`, `AdminRefundSendResult`.

### Patch Changes

- e1ef424: Document `409 default_destination` on `stores.removePayoutDestination`: the current default cannot be removed until another destination has become the default.

## 5.31.0

### Minor Changes

- 5b4163e: Shop earnings and payout destinations.

  - `sdk.stores.getEarnings`, `getEarningsEntries` and `getPayout`: a shop's balances by payout state, each paid order's entitlement, and one payout with its settlement lines.
  - `sdk.stores.getPayoutDestinations`, `addPayoutDestination`, `setDefaultPayoutDestination`, `cancelPendingDefault` and `removePayoutDestination`: masked destinations, with the cooling-off and pending default.
  - `stepUpRequired(error)`: whether a change needs a fresh second factor first.
  - New types: `PayoutState`, `EarningsBalance`, `ShopEarnings`, `ShopPayoutEntry`, `ShopPayoutEntriesPage`, `ShopPayoutEntriesParams`, `ShopPayout`, `PayoutDestinationLabel`, `PayoutMethodType`, `PayoutMethodOption`, `PayoutBankOption`, `PayoutDestination`, `PayoutDestinationsState`, `PayoutDestinations`, `AddPayoutDestinationInput`, `PayoutDestinationRejection`.
  - `StoreSettings.payout_method`, `payout_mpesa_number`, `payout_bank_name` and `payout_account_number` are deprecated; updates ignore them.

## 5.30.0

### Minor Changes

- 7ba0a99: Shop orders.

  - `sdk.orders.cancel(id, { reason, note? })` (`POST /orders/:id/cancel`), returning the refund owed and any shop pause.
  - `sdk.orders.getById` types the shop's fields: `items`, `settlement` and `next_step`.
  - `OrderHistoryEntry.next_step` on seller history.
  - New types: `ShopNextStep`, `ShopHolder`, `ShopStep`, `ShopSettlement`, `SettlementLine`, `OrderItem`, `ShopOrderFields`, `ShopCancelReason`, `CancelOrderInput`, `CancelOrderResult`.

## 5.29.0

### Minor Changes

- d3da91a: `CreateCheckoutInput.listing_ids` orders only the picked cart lines; every other line stays in the cart. New refusal: `invalid_selection` (a picked listing is not in the cart).

## 5.28.0

### Minor Changes

- de73f59: `checkouts.cancel(checkoutId)` cancels one of the buyer's unpaid checkouts (`POST /orders/checkouts/:id/cancel`) and answers the cancelled checkout. New types: `CancelCheckoutResponse`, `CancelCheckoutRefusalCode`.

## 5.27.0

### Minor Changes

- ce011da: `orders.getHistory()` now returns `OrderHistoryEntry[]`: each order with `items` (its first four lines: `listing_id`, `title`, `image_url`, `quantity`), `item_count`, `checkout_id` and `invoice_number`. With `role: 'seller'`, only paid orders are listed.

## 5.26.0

### Minor Changes

- 5af9312: `notifications.liveUnread(options?)` returns a `LiveUnread`: a bell's unread count kept current without a reload.
  - It reads the count once, then follows the live notification stream.
  - While the stream is not open (connecting, refused, failed), it polls on resume (window focus or document visibility by default) and every minute.
  - After a refusal or failure it asks for a new stream at most every ten minutes.
  - Create one per page and share it between bells. The first subscriber starts it; the last one to leave stops it and closes the socket.
  - Options: `surface` (default `web`) and `onResume`.

## 5.25.0

### Minor Changes

- 04e8036: Live notifications.

  - `notifications.stream(options?)` and `notifications.connectStream(options?)` return a managed `NotificationStream`:
    - it requests a one-use ticket (`POST /notify/notifications/stream/tickets`) and opens the socket for its `surface` (`web` by default);
    - it delivers `hello`, `item`, `read`, `flash` and `flash_resolved` frames, and tracks `unread`;
    - on close code 4001 it reconnects at once with a fresh ticket; otherwise it reconnects with jittered backoff. Close code 4003 (revoked), a protocol error, or a 401/403 ticket refusal stops it (`failed`).
  - `notifications.unread()` (`GET /notify/notifications/unread`) returns `{ unread_count }`.
  - `Notification` gains optional `data`, `category`, `event_type`, `actions`, `link` and `count`. `metadata` is deprecated (never sent). `NotificationType` lists the further values the API returns.
  - `markRead` documents its limit of 90 ids per call.

## 5.24.0

### Minor Changes

- 46ec4e6: Platform settings gain a `Notifications` group and three value kinds:

  - `choice`, with the allowed values in `options`;
  - `number`, a whole number from `min` to `max`, with an optional `unit`;
  - `recipients`, comma-separated account ids or `iam:<id>`.

  New `admin.sendTestNotification()` (`POST /admin/notifications/test`, `broadcast:send`) sends a test notification to the caller only and returns `SendTestNotificationResult`. `503 notifications_unavailable` means nothing was sent.

## 5.23.0

### Minor Changes

- 5671894: Categories carry an optional `section` (`'fashion' | 'home'`) and `new_only` flag. New helpers:

  - `categorySection` reads the section, defaulting to fashion;
  - `isNewOnlyCategory` and `isConditionAllowed` check the condition rule;
  - `categoriesBySection` splits a category list by section.

  Creating or editing a listing as used in a new-only category is `409 new_only_category`.

## 5.22.0

### Minor Changes

- c1b615c: Bale orders carry the buyer protection fee: `BaleOrder` gains `bpf_kes` and `amount_due_kes` (the bales' price plus the BPF, what the buyer pays), and `wholesale.createBaleOrder` returns `CreatedBaleOrder` with both.

## 5.21.0

### Minor Changes

- b4103b8: Cart lines carry their availability: `CartItem` gains `quantity`, `status`, `stock_quantity` and `available_quantity` (already returned by `GET /listings/cart`). New helpers `cartLineAvailability`, `isCartLineBuyable` and `partitionCart` classify each line as available, limited, reserved, sold or unavailable, so a client can fix the cart before checkout. `CartItem.delivery_fee` is deprecated: delivery is priced per shop at checkout.

## 5.20.0

### Minor Changes

- fb0f565: Add `sdk.checkouts.create` and `sdk.checkouts.get` with typed `Checkout` totals, including the buyer protection fee (`bpf`, `bpf_total`), and `checkoutRefusal(error)` to read a refusal's details. `APIError` gains `body`, the decoded error body. `cart.checkout()` is deprecated.

## 5.19.0

### Minor Changes

- d994eb2: - New self-service methods for IAM users:
  - `iam.listSessions()` returns this user's live sessions. The one making the request is marked `current`.
  - `iam.endSession(id)` ends one of those sessions.
  - `iam.listSignIns({ limit? })` returns recent sign-in attempts, both successful and refused.
  - New administration methods (require `roles:grant`):
    - `iam.listUserSessions(orgId, userId)`
    - `iam.endUserSession(orgId, userId, sessionId)`
    - `iam.endAllUserSessions(orgId, userId)` signs the user out of every device now without disabling them.
    - `iam.listUserSignIns(orgId, userId, { limit? })`
  - New types: `IamSession`, `IamSessionsResult`, `IamSignIn`, `IamSignInsResult`, `IamSignInFailureReason`.
- d994eb2: - `admin.listSettings()` returns every platform setting with its current value, who last changed it and why, and whether it can be changed from the console.
  - `admin.getSetting(key)` returns one setting and its change history.
  - `admin.changeSetting(key, { value, reason })` changes an editable setting. It requires `roles:grant` and a recent passkey. It refuses payment and messaging settings (`not_editable`), and refuses a change that would remove the caller's own operator domain (`would_lock_you_out`).
  - New types:
    - `PlatformSetting`
    - `PlatformSettingDetail`
    - `PlatformSettingChange`
    - `PlatformSettingKind`
    - `PlatformSettingGroup`
    - `ChangePlatformSettingInput`
    - `ChangePlatformSettingResult`

## 5.18.0

### Minor Changes

- 4db1513: - New methods for the messaging safety queue:
  - `admin.listMessageReports({ status?, page? })` returns `AdminMessageReportList`: reported conversations and messages, oldest first. Each carries the reported side's recent risk signals and a `priority`.
  - `admin.getMessageReport(id)` returns `AdminMessageReportDetail`: the report, its thread as delivered, and the unmasked original when it may be released. It requires `audit:read` and a recent passkey. Opening a report is audited.
  - `admin.resolveMessageReport(id, { status, outcome, note? })` returns `ResolveMessageReportResult`. A repeat of the same resolution is a safe retry; a conflicting one is 409.
  - `AdminPayoutItem` gains `needs_correlation`, and `admin.listPayouts()` accepts `needs_correlation: 0 | 1`. This finds Daraja payouts whose provider reference must be repaired with `admin.repairPayoutCorrelation()`.
  - New types:
    - `AdminMessageReport`
    - `AdminMessageReportList`
    - `AdminMessageReportDetail`
    - `AdminMessageReportThreadMessage`
    - `MessageReportStatus`
    - `MessageReportOutcome`
    - `MessagingSide`
    - `ResolveMessageReportInput`
    - `ResolveMessageReportResult`

## 5.17.1

### Patch Changes

- cd109d2: - Fixed: an expiring access token whose refresh is refused (400 or 401) now behaves like a refusal after a 401. The SDK calls `onAuthExpired` and rejects with `APIError` 401 `session_expired`.
  - Before this fix, the request rejected with a plain internal error ("Refresh credentials are invalid.") and `onAuthExpired` never fired. Apps could not tell that the session had ended.
  - Transient refresh failures (offline, 5xx) still propagate unchanged and keep the session.

## 5.17.0

### Minor Changes

- fdcc779: - Add `admin.completeLibraryOccurrence(slug, dueOn, note?)`. It records one occurrence of a scheduled Library routine as done and returns `LibraryOccurrenceRecorded`.
  - Only operators whose role is in the document's audience may call it.
  - Errors: 409 when the occurrence is already recorded, and 422 `invalid_occurrence` with a `reason` for a day that cannot be recorded.
  - `LibraryDocumentSummary` gains two fields:
    - `schedule` (`LibrarySchedule`): the rules, a plain-words label, notice and grace;
    - `routine` (`LibraryRoutineState`): the current occurrence and its status, the next due day, and the missed count.
  - `LibraryDocument` gains `occurrences` (recent history, with who recorded each) and `can_record`.
  - `LibraryCadence` gains `yearly`.
  - New types:
    - `LibraryWeekday`
    - `LibrarySeason`
    - `LibraryScheduleRule`
    - `LibrarySchedule`
    - `LibraryOccurrenceStatus`
    - `LibraryCompleter`
    - `LibraryOccurrence`
    - `LibraryRoutineState`
    - `LibraryOccurrenceRecorded`

## 5.16.0

### Minor Changes

- 295e474: - Add `admin.listLibrary()`, which returns `LibraryListing`: the operations-library documents the caller may read, as summaries with review due dates, plus `can_read_all`.
  - Add `admin.getLibraryDocument(slug)`, which returns `LibraryDocument`: one document with its markdown body. A document the caller may not read returns 404, exactly like a missing one.
  - New types: `LibraryKind`, `LibraryCadence`, `LibraryDocumentSummary`, `LibraryDocument` and `LibraryListing`.
  - `AdminPermission` gains `library:read_all`.

## 5.15.0

### Minor Changes

- fa88f38: - Add `orders.getDocument(orderId)`. It returns an order's invoice or receipt as a PDF: `{ kind: 'invoice' | 'receipt', filename, blob }`. It reads `GET /orders/:id/document`, and errors with `document_not_found` (404) when the order has no document.
  - Add `APIClient.getFile(path, params?, options?)`, a GET whose body is a file. It returns `{ blob, contentType, headers }`, with the same authentication, token refresh, retries and error decoding as every other request.
  - New types: `OrderDocument`, `OrderDocumentKind` and `FileResponse`.

## 5.14.0

### Minor Changes

- a8b2ee4: - Add admin methods for the sign-in client registry, which require `clients:manage`:
  - `listOAuthClients()` and `getOAuthClient()`;
  - `registerOAuthClient()`, which returns a confidential client's secret once only;
  - `deactivateOAuthClient()`;
  - `setOAuthClientRedirectUris()` and `setOAuthClientScopes()`.
  - Add admin methods for OIDC signing keys, which require `oidc:rotate_keys`: `listOidcSigningKeys()` returns key metadata only, and `rotateOidcSigningKey()` runs the rotation.
  - New types: `OAuthClientSummary`, `OAuthClient`, `RegisterOAuthClientInput`, `RegisteredOAuthClient`, `OAuthClientType`, `OAuthClientTrustLevel` and `OidcSigningKey`.
  - `AdminPermission` gains `clients:manage` and `oidc:rotate_keys`.
  - The docs and examples now use the canonical API host, `https://api.mitumba.africa`.

## 5.13.0

### Minor Changes

- 9b9c654: - `OAuthAuthorizeInput` gains an optional `nonce`. It's forwarded by `oauth.authorize()` and `oauth.silentAuthorize()` and echoed in the id_token's `nonce` claim, so a relying party can bind the id_token to its request.
  - `auth.verifyOtp()` now returns `AuthTokens | TwoFactorRequired`. A phone sign-in to an account with two-factor authentication returns the challenge (narrow with `'requires_2fa' in result`) and persists nothing. Finish it with `verify2FA()` or the passkey ceremony, as with `login()`. Accounts without 2FA are unchanged.

## 5.12.0

### Minor Changes

- a65d00d: OAuth token exchange for relying parties. `OAuthTokenResult` gains `id_token`, and `refresh_token` is now optional. It's present only when the exchange yields a Mitumba session. Other relying parties receive an access token addressed only to themselves, limited to the consented scope, and no refresh token. `exchangeCode()` persists a client session only when a `refresh_token` is returned, and otherwise returns the result untouched. `userinfo()` documents passing a relying party's own access token through `headers`.

## 5.11.0

### Minor Changes

- cc7f873: `Business` now carries `phone` (the contact / payout number in E.164), and `UpdateBusinessInput` accepts `phone` and `null` for `county` or `phone` to clear them. `county` must be a region name from `sdk.markets.regions()` and is stored canonically; an invalid county or phone is a 400 (`invalid_county` / `invalid_phone`). `becomeSeller` and `becomeBaleSeller` now store the phone they are given on the business, and validate both fields the same way.

## 5.10.0

### Minor Changes

- 1ae1738: Add `sdk.markets.regions(code)` (public `GET /markets/:code/regions`) returning a market's first-level regions, e.g. Kenya's 47 counties, with the market's `label`/`plural` for them. Send a region's canonical `name` back to the API. New root helpers `findRegion(regions, name)` (canonical name after trimming, otherwise exact) and `regionById(regions, id)`, plus the `MarketRegion` and `MarketRegionsResponse` types.

## 5.9.0

### Minor Changes

- 6edbb64: Add `admin.listAuditLog(query)` for the attributed, filterable audit trail (`GET /admin/audit`): filters by `actor`, `action`, `target_type`, `target_id`, `since`/`until`, and keyset paging via `before` / `next_cursor`. Audit entries now carry an optional resolved `actor` (`user` | `iam` | `unknown` with email, display name and organization), and `target_id` is nullable.

## 5.8.0

### Minor Changes

- b006582: Admin list filters and wholesale review: `sdk.admin.listStores({ seller_id })` lists one seller's stores; `sdk.disputes.list({ status: 'all', q })` lists every status and searches by dispute, order, buyer or seller ID; `sdk.admin.listWholesaleApplications({ status: 'pending' | 'rejected' })` and `sdk.admin.rejectWholesaleStore(storeId, reason)` give wholesale applications a real rejection; `AdminWholesalePendingStore` gains its review fields.

## 5.7.0

### Minor Changes

- 2bea4d1: Add IAM self-service: `sdk.iam.regenerateBackupCodes(password)` replaces an IAM user's recovery codes, and `sdk.iam.deleteMethod(methodId, password)` removes one of their own second factors (refused with `last_factor` when it is the only verified one).

## 5.6.0

### Minor Changes

- 3eb222b: Add `sdk.markets.list()` (public `GET /markets`) and market-driven helpers: `formatMoney`, `formatAmount`, `formatMoneyCompact`, `normalizePhone`, `isValidPhone`, `formatPhone`, `maskPhone`, `findMarket` and `activeMarkets`. Clients can now read a market's currency, calling code, phone rules and region naming at runtime instead of hardcoding Kenya.

## 5.5.0

### Minor Changes

- cf7890a: Add the typed `sdk.iam` module for organization-scoped operator sign-in, activation, passkey/TOTP verification, session lifecycle, organization administration, and IAM-user provisioning. IAM access tokens now refresh through the IAM refresh endpoint automatically.

## 5.4.0

### Minor Changes

- 3dfc8e2: Add `sdk.oauth.silentAuthorize()` for the `prompt=none` silent-SSO attempt. It performs the no-interaction authorize and returns a discriminated `SilentAuthorizeResult` — `{ ok: true, code, state }` on a silent mint, or `{ ok: false, reason: 'login_required' | 'interaction_required' | 'unauthenticated' }` for the expected fallbacks (returned, not thrown) — so a first-party app can attempt silent sign-in and fall back cleanly. Only genuinely unexpected errors throw.

## 5.3.0

### Minor Changes

- 120993d: Add OIDC consent support to `sdk.oauth`: `grantConsent()`, `revokeConsent()`, and `listConsents()` wrap the consent endpoints, and `authorize()` now returns `OAuthAuthorizeResult | OAuthConsentRequired` for `first_party_consent` clients (narrow with the new `isConsentRequired()` guard). Adds `OAuthConsentInput`, `OAuthConsent`, `OAuthConsentRevokeResult`, and `OAuthConsentRequired` types.

## 5.2.0

### Minor Changes

- 238c5d7: Add OIDC provider-client helpers to `sdk.oauth`: `discover()` (OpenID discovery document), `getJwks()` (public signing keys), and `userinfo()` (the current session's claim set). Wraps the provider's `/auth/oauth/openid-configuration`, `/auth/oauth/jwks.json`, and `/auth/oauth/userinfo` endpoints, with `OpenIdConfiguration`, `Jwks`/`Jwk`, and `UserInfo` types.

## 5.1.0

### Minor Changes

- 98ad1a4: Add `sdk.oauth` session hand-off (authorize + exchangeCode) for the relying-party OAuth authorization-code + PKCE flow.

## 5.0.0

### Major Changes

- c8495dd: `AuthModule.logout()` now reads the refresh token the SDK holds and revokes exactly that session server-side, then **always** clears local tokens — even when the request fails or there is no token — so the device is signed out regardless. It is idempotent and returns `{ ok, revoked }`, where `revoked` is true only when the server confirmed revocation (Mitumba-Ltd/mitumba#328).

  **Breaking:** `logout()` no longer takes a `{ refresh_token }` argument — the SDK owns its stored token. Callers that passed one (including an empty placeholder) must drop the argument: `sdk.auth.logout()`.

### Minor Changes

- 95435db: Add `Order.buyer_county` (nullable). A seller sees the buyer's first name and county before payment, while `buyer_phone`/`delivery_address` remain gated to the `paid`→`delivered` handover window (Mitumba-Ltd/mitumba#321). Additive, non-breaking.

## 4.0.0

### Major Changes

- 37f3a23: `SettingsModule.updateProfile` now resolves to the updated `UserProfile` instead of `{ ok: true }`, so a profile edit no longer needs a follow-up `getProfile()` to read back the server-normalized result (Mitumba-Ltd/mitumba#330).

  `UpdateProfileInput` is now documented with the server-enforced contract: a non-empty display name (max 80), canonical Kenyan `+254` phone (unique — `phone_taken` 409), one of Kenya's 47 county names, a bounded bio (max 500), and a trusted-CDN avatar URL. Invalid input is rejected with `invalid_input` (400).

  Migration: if you read the old `{ ok: true }` result, drop that check — a resolved promise already means success, and the resolved value is now the profile.

### Patch Changes

- b541bc4: Document the visibility rules for `Order.buyer_phone` and `Order.delivery_address`: both are always visible to the buyer, but visible to the seller only during the `paid`→`delivered` handover window and `null` otherwise (Mitumba-Ltd/mitumba#321). The fields were already nullable, so this is a documentation-only change — no type or runtime behavior changes.

## 3.1.0

### Minor Changes

- 056d657: Add store-level aggregates and pagination metadata to `reviews.list()`. The response now includes `rating_counts` (a 1–5 star histogram across all of a store's reviews), `page_size`, and `has_more`, exposed through the new `StoreReviewsPage` return type.

## 3.0.0

### Major Changes

- f32245a: `CreateReviewInput.order_id` is now **required**. The server has always rejected a review without an order and enforces one review per order (Mitumba-Ltd/mitumba#307), so omitting `order_id` only ever produced a runtime 400 — the type now reflects that. `ReviewsModule.create` documents the `review_not_allowed` and `already_reviewed` error codes it can throw.

  Migration: pass the delivered/completed `order_id` you are reviewing (you almost certainly already do). This is a type-only tightening; no runtime behavior changed.

## 2.1.0

### Minor Changes

- 026c9a6: Add `wholesale.removeBaleImage(baleId, index)` to delete a bale photo, completing the bale image management surface alongside `presignBaleImage` / `uploadBaleImage` (shipped in 1.33.0). Backed by `DELETE /listings/bales/:baleId/images/:index` and returns `{ ok: true }`.

## 2.0.0

### Major Changes

- 62fc629: Retire Messaging v1. The deprecated v1 methods are removed from `MessagesModule`:

  - Conversations and messages: `list`, `getThread`, `send`, `markRead`
  - Realtime sockets: `connectTyping`, `connectInbox`, `connectInboxFresh`
  - Moderation: `createReport`, `createBlock`, `removeBlock`

  Every client is on Messaging v2 and the backend now returns `410` for the v1 `/notify/messages*` routes (Mitumba-Ltd/mitumba#346). Migrate to the v2 surface: `listConversations` / `listStoreConversations`, `resolveThread` + `listThreadMessages`, `sendThreadMessage`, `advanceThreadReadCursor`, managed realtime (`createMessagesRealtimeConnection` / `connectMessagesRealtime`), and `createMessagingReport` / `createMessagingBlock` / `removeMessagingBlock`.

## 1.33.0

### Minor Changes

- 09006f9: feat(wholesale): bale image upload and bale-seller analytics

  Add three methods to `WholesaleModule`:

  - `presignBaleImage(baleId, index)` and `uploadBaleImage(baleId, file, index)` — bale image upload, mirroring the listing image flow (multipart upload, slot 0 is the cover).
  - `getAnalytics(period?)` — performance analytics for the session-resolved wholesale store.

  Adds the `BaleImageUploadResult` and `WholesaleAnalytics` types. Backward compatible. Closes #170 and #171.

## 1.32.1

### Patch Changes

- a0159b4: Expose the complete Messaging v2 capability response so clients can gate HTTP, realtime, migration, and attachment behavior safely.

## 1.32.0

### Minor Changes

- 11943ef: Define and export the additive Messaging v2 public contracts, correlated resource unions, cursor and idempotency inputs, error guard, and stable realtime errors while preserving the partner-based v1 API.
- 11943ef: Add Messaging v2 conversation and thread methods, cursor-paged idempotent messages, monotonic reads, derived-context moderation, private attachment staging, injectable WebSocket transport, and managed resumable realtime.

### Patch Changes

- 11943ef: Preserve valid sessions when token refresh or replay fails transiently, forward abort signals to refresh, and add a fresh-token legacy inbox connection.

## 1.31.0

### Minor Changes

- 78cfd0a: Add `listingShareUrl`, `storeShareUrl` and `baleShareUrl`: validated builders for canonical go.mitumba.africa share links with a configurable staging origin.

## 1.30.1

### Patch Changes

- c38a456: Keep approved-but-not-yet-disbursed payouts visible in the approval queue, with the approval timestamp and operator id.

## 1.30.0

### Minor Changes

- ae3456b: Add the contracts the standalone admin console needs:

  - public auth capabilities and backup-code regeneration
  - assisted recovery request, status, cancellation, completion, review queue and audit events
  - operator permission and role management, audit trail, payout approval queue, approve/hold, correlation repair, and wholesale moderation
  - typed admin permissions, authentication strength, role presets, operators, pending payouts and recovery records
  - one-time root setup using a protocol header rather than placing the bootstrap secret in a JSON body
  - custom request headers that cannot override the SDK-managed Authorization header

  Also makes the three previously dead IP-blocking methods real by matching the backend endpoints, while preserving their published call signature as a deprecated overload.

## 1.29.0

### Minor Changes

- 1323003: Add provider-neutral `pay.initiateCheckout()` types, transport, and continuation actions for the deployed checkout initiation route.

## 1.28.0

### Minor Changes

- 87acbde: Add `pay.getCheckoutStatus(orderId, options?)` with typed retail and bale checkout lifecycle responses, polling guidance, payment-attempt metadata, and package-root lifecycle type exports. Deprecate `pay.getStatus()` without changing its legacy route, declaration, or runtime response.

## 1.27.1

### Patch Changes

- 5bb8a5c: Add `buyer_name` and `store_name` to `BaleOrder` type (backend already returns them).

## 1.27.0

### Minor Changes

- b0e55c5: Wholesale Phase D + wholesaler onboarding:

  - `sdk.auth.becomeBaleSeller(input)` — grant `bale_seller` role (POST /auth/become-bale-seller)
  - `sdk.wholesale.createBaleOrder(input)` — create a bale order (buyer)
  - `sdk.wholesale.myBaleOrders()` — buyer's bale orders
  - `sdk.wholesale.incomingBaleOrders()` — seller's incoming bale orders
  - `sdk.wholesale.getBaleOrder(id)` — order detail with events
  - `sdk.wholesale.transitionBaleOrder(id, action)` — advance order status

  New exported types: `BecomeBaleSellerInput`, `BaleOrder`, `BaleOrderEvent`, `BaleOrderStatus`, `BaleFulfillment`, `CreateBaleOrderInput`

## 1.26.0

### Minor Changes

- 490e294: Wholesale vertical (Phases A–C):

  **Foundation (Phase A):**

  - New types: `BusinessType` (`'individual' | 'business'`), `SellerType` (`'retail' | 'bale'`)
  - `BecomeSellerInput.business_type` — replaces the overloaded `seller_type` field (kept as deprecated alias)

  **Wholesale module (Phases B+C) — `sdk.wholesale`:**

  - `getWholesaleStore()` — get user's wholesale store + depots
  - `saveWholesaleStore(input)` — create/update wholesale store (bale_seller only)
  - `addDepot(input)` / `removeDepot(id)` — manage depots
  - `createBale(input)` — create a bale listing (requires verified store)
  - `getBale(id)` — get bale detail (public)
  - `updateBale(id, input)` — update a bale
  - `removeBale(id)` — soft-delete a bale
  - `myBales()` — list user's bales
  - `wholesaleFeed(params?)` — browse the wholesale feed (public)

  New exported types: `BusinessType`, `SellerType`, `BaleGrade`, `BaleType`, `WholesaleStore`, `WholesaleDepot`, `Bale`, `BaleDetail`, `CreateBaleInput`, `WholesaleFeedParams`, `BaleFeedItem`, `SaveWholesaleStoreInput`, `AddDepotInput`

## 1.25.0

### Minor Changes

- 53839ca: Three features in one release:

  **1. Inbox Realtime** (`sdk.messages`)

  - `connectInbox()` — user-scoped WebSocket for live conversation list updates
  - New type: `InboxRealtimeEvent`

  **2. UserProfile fields**

  - Add `county`, `bio`, `avatar_url` to `UserProfile` (removes last `as any` cast in profile settings)

  **3. WebAuthn / Passkeys** (Phase 4 of multi-method 2FA)

  - `TwoFactorMethodType` now includes `'passkey'`
  - `sdk.settings.startPasskeyRegistration(input?)` — begin passkey registration
  - `sdk.settings.finishPasskeyRegistration(methodId, credential)` — complete attestation
  - `sdk.auth.startPasskeyLogin(input)` — get assertion options for login
  - `sdk.auth.finishPasskeyLogin(input)` — submit assertion, receive tokens

  New exported types: `InboxRealtimeEvent`, `PublicKeyCredentialCreationOptionsJSON`, `RegistrationResponseJSON`, `PublicKeyCredentialRequestOptionsJSON`, `AuthenticationResponseJSON`

## 1.24.1

### Patch Changes

- 1b9aa1b: Add `email_2fa_available?: boolean` to `UserProfile` — platform flag for whether email 2FA is offered.

## 1.24.0

### Minor Changes

- d8aca26: Complete multi-method 2FA (Phase 3):

  - `sdk.auth.sendLogin2FAChallenge({ temp_token, method_id })` — request SMS/email code at login time (POST /auth/2fa/login/challenge)
  - `UserProfile.sms_2fa_available` — whether the platform offers SMS as a 2FA method

## 1.23.0

### Minor Changes

- 9ab3e9f: Add multi-method 2FA to `sdk.settings`:

  - `list2FAMethods()` — list all 2FA methods
  - `add2FAMethod(input)` — add totp/sms/email method
  - `verify2FAMethod(id, code)` — confirm pending method
  - `enable2FAMethod(id, code)` — re-enable disabled method
  - `disable2FAMethod(id, code)` — disable method (keep credentials)
  - `delete2FAMethod(id, code)` — permanently remove method
  - `setPrimary2FAMethod(id)` — set default login method
  - `challenge2FAMethod(id)` — resend sms/email code

  Updated types:

  - `TwoFactorRequired.methods` — available methods at login
  - `Verify2FAInput.method_id` — specify which method to verify against
  - `UserProfile.two_factor_methods_count` — count of verified methods

  New exported types: `TwoFactorMethod`, `TwoFactorMethodType`, `Add2FAMethodInput`, `Add2FAMethodResult`

## 1.22.0

### Minor Changes

- 8dd1234: 2FA lifecycle + messages store authorship:

  - `sdk.settings.enable2FA(code)` — re-enable 2FA using existing secret (POST /auth/2fa/enable)
  - `sdk.settings.delete2FA(code)` — permanently remove 2FA secret (DELETE /auth/2fa)
  - `UserProfile.totp_configured` — whether a TOTP secret is on file (distinct from `totp_enabled`)
  - `SendMessageInput.from_store` — marks message as sent by the store side
  - `Message.from_store` — orientation field on received messages (1 = store side, 0 = buyer)

## 1.21.0

### Minor Changes

- c4ebfe0: Add account deletion flow:

  - `sdk.stores.delete(storeId)` — delete a store (blocked if active obligations)
  - `sdk.auth.getDeletionEligibility()` — check if account can be deleted
  - `sdk.auth.requestAccountDeletion()` — send confirmation email
  - `sdk.auth.confirmAccountDeletion({ token, code? })` — confirm deletion (clears session)

  Also: `APIClient.delete()` now supports an optional request body (for DELETE-with-body endpoints).

## 1.20.0

### Minor Changes

- df0b869: Update messages types to match grouped conversation backend:

  - `SendMessageInput`: add optional `order_id`
  - `Conversation`: now grouped per-partner with `partner_name`, `store_name`, `unread_count`
  - `Message`: add optional `order_id`

## 1.19.0

### Minor Changes

- e0c502d: **Self-contained token lifecycle — sessions can no longer silently die:**

  1. `auth.login()`, `auth.register()`, `auth.verifyOtp()`, `auth.verify2FA()` now **auto-persist** tokens internally. Consumers no longer need to call `setToken()` after login.
  2. `auth.logout()` now **auto-clears** the stored session.
  3. `onAuthExpired` now fires on **any 401 with no usable refresh token** — not just on refresh failure. Prevents infinite 401 loops.
  4. `setToken()` guards against empty refresh tokens (treats `""` as missing).
  5. New: `sdk.setSession({ access_token, refresh_token })` — explicit method that requires both tokens.

## 1.18.0

### Minor Changes

- 6854904: Add `sdk.stores.getFollowing(params?)` — list stores the authenticated user follows (GET /listings/stores/following).

  New exported type: `FollowedStore`

## 1.17.0

### Minor Changes

- fa4f435: Add optional `media: string[]` to `Listing`, `SearchResult`, and `WishlistListing` — array of all image CDN URLs ordered by position, enabling swipeable carousels in list views.

## 1.16.0

### Minor Changes

- e4d42b7: Extend `sdk.admin` with 25 new platform management methods (all backends live):

  - **Users**: `listUsers`, `getUser`, `setUserRole`, `revokeUserSessions`
  - **Stores**: `listStores`, `getStore`
  - **Verification**: `listVerifications`, `approveVerification`, `rejectVerification`
  - **STI**: `adjustSti`, `getStiEvents`
  - **Listings**: `listListings`, `removeListing`, `reinstateListing`
  - **Orders**: `listOrders`, `getOrder`, `forceTransitionOrder`
  - **Payouts**: `getPayoutSummary`, `listPayouts`, `disbursePayout`
  - **Metrics**: `getStatsTimeseries`, `getStatsByCity`
  - **Reports**: `listReports`, `resolveReport`
  - **Reviews**: `removeReview`, `reinstateReview`
  - **VAZI**: `listVaziOutfits`, `removeVaziOutfit`, `reinstateVaziOutfit`
  - **Broadcast**: `broadcast`

  Add `sdk.reports` module (user-facing):

  - `create(input)` — flag a listing/review/store/user for admin review (POST /listings/reports)

  New exported types: `AdminUserListItem`, `AdminUserDetail`, `AdminStoreListItem`, `AdminStoreDetail`, `AdminVerificationItem`, `StiEvent`, `AdminListingItem`, `AdminOrderListItem`, `AdminOrderDetail`, `AdminPayoutItem`, `AdminReport`, `AdminVaziOutfit`, `CreateReportInput`

## 1.15.0

### Minor Changes

- df5983b: Add `sdk.uploads.upload(file)` — generic file upload (POST /listings/uploads). Returns `{ url }` with the public CDN URL.

## 1.14.0

### Minor Changes

- 256621f: Add `sdk.disputes` module for order dispute management:

  **Buyer methods:**

  - `raise(orderId, input)` — open a dispute (POST /orders/:orderId/dispute)
  - `getForOrder(orderId)` — get dispute for an order (GET /orders/:orderId/dispute)
  - `get(disputeId)` — get dispute by ID (GET /orders/disputes/:id)
  - `addEvidence(disputeId, input)` — add evidence (POST /orders/disputes/:id/evidence)
  - `escalate(disputeId)` — escalate to admin (POST /orders/disputes/:id/escalate)
  - `withdraw(disputeId)` — withdraw dispute (POST /orders/disputes/:id/withdraw)

  **Seller methods:**

  - `respond(disputeId, input)` — accept or contest (POST /orders/disputes/:id/respond)

  **Admin methods:**

  - `list(params?)` — list all disputes (GET /orders/disputes)
  - `resolve(disputeId, input)` — resolve dispute (POST /orders/disputes/:id/resolve)

  New exported types: `Dispute`, `DisputeEvidence`, `DisputeEvent`, `DisputeReason`, `DesiredResolution`, `DisputeStatus`, `RaiseDisputeInput`, `RespondDisputeInput`, `ResolveDisputeInput`, `DisputeListParams`

## 1.13.0

### Minor Changes

- 826ea36: Add `sdk.admin` module for platform administration (requires admin role):

  - `blockIp(ip, durationHours?)` — block an IP address (POST /admin/block-ip)
  - `unblockIp(ip)` — remove IP block (POST /admin/unblock-ip)
  - `getBlockedIps()` — list blocked IPs (GET /admin/blocked-ips)
  - `getSystemStats()` — platform statistics (GET /admin/stats)
  - `suspendUser(userId, reason)` — suspend account (POST /admin/users/:id/suspend)
  - `unsuspendUser(userId)` — reactivate account (POST /admin/users/:id/unsuspend)
  - `verifyStore(storeId)` — grant verified badge (POST /admin/stores/:id/verify)
  - `unverifyStore(storeId)` — revoke verified badge (POST /admin/stores/:id/unverify)

  New exported types: `BlockedIp`, `SystemStats`

## 1.12.0

### Minor Changes

- 0eaaa6c: Reliable token lifecycle:

  - **IndexedDB token persistence** — tokens survive browser cleanup (falls back to in-memory for Node/Edge)
  - **Proactive refresh** — checks JWT expiry before every request, refreshes if <60s remaining
  - **`onAuthExpired` callback** — fires only when refresh token is truly dead (user needs to re-login)
  - **`sdk.hydrate()`** — restores tokens from IndexedDB on app boot
  - **`sdk.isAuthenticated()`** — checks if a valid session exists in the store

  New exports: `TokenStore` (interface), `MemoryTokenStore`, `IDBTokenStore`, `createTokenStore`

## 1.11.0

### Minor Changes

- aa33622: Add `sdk.cart.updateQuantity(listingId, quantity)` — update cart item quantity (PATCH /listings/cart/:listingId).

## 1.10.0

### Minor Changes

- 44132b3: Add optional `featuring` param to `VaziFeedParams` — filters outfits containing a specific listing ID.

## 1.9.0

### Minor Changes

- 4a44843: Add `sdk.vazi.getOutfit(outfitId)` — get a single outfit with full item details (GET /vazi/outfits/:id).

  New exported types: `VAZIOutfitDetail`, `VAZIOutfitDetailItem`

## 1.8.0

### Minor Changes

- 8e71710: Add `totp_enabled: boolean` to `UserProfile` type — indicates whether the user has 2FA enabled.

## 1.7.0

### Minor Changes

- 2275695: Add `sdk.reviews.getReviewableOrders(storeId)` — returns orders eligible for review (delivered/completed, not yet reviewed). GET /listings/stores/:storeId/reviews/eligible.

  New exported type: `ReviewableOrder`

## 1.6.0

### Minor Changes

- 5960b53: Add to `sdk.messages`:

  - `markRead(partnerId, storeId?)` — mark messages from a partner as read (POST /notify/messages/:partnerId/read)
  - `connectTyping(partnerId)` — connect to typing indicator WebSocket (returns native WebSocket instance)

  Also adds `getBaseUrl()` to `APIClient`.

## 1.5.0

### Minor Changes

- 56413b5: Pre-launch unified update (issue #153):

  - **Orders**: `Order` type now includes `listing_title`, `listing_image_url`, `listing_condition`, `listing_size`, `buyer_name`, `buyer_phone`, and `delivery_address`
  - **Stores**: Add `uploadLogo(storeId, file)` and `uploadBanner(storeId, file)` methods (multipart upload, returns CDN URL)
  - **Listings**: Add `image_url` field to `Listing` type (full CDN URL of first image)

  New exported type: `DeliveryAddress`

## 1.4.0

### Minor Changes

- af08ce5: Update `CartItem` and `WishlistListing` types to match backend response:

  - `CartItem`: replace `image_keys` with `image_url` (full CDN URL), add `delivery_fee`, remove `id`/`added_at`
  - `WishlistListing`: replace `image_keys` with `image_url`, add `size`, remove `store_id`/`category_id`/`city_id`/`status`/`created_at`

## 1.3.0

### Minor Changes

- 32a2307: Add home feed methods to `sdk.listings`:

  - `getTrending(categoryId?)` — trending listings (GET /listings/trending)
  - `getTopStores()` — top stores for home feed (GET /listings/top-stores)
  - `getForYou()` — personalized listings (GET /listings/for-you)

## 1.2.0

### Minor Changes

- 8037ec9: Add `size` field to `Listing` (as `string | null`), `CreateListingInput` (as optional `string`), and `CartItem` (as `string | null`). Also adds `store_slug` to `CartItem`.

## 1.1.0

### Minor Changes

- 684cdd5: Add `sdk.listings.uploadImage(listingId, file, index)` — uploads a listing image directly via multipart/form-data (POST /listings/:id/images/upload). Returns `{ r2_key, image_id, url }`.

## 1.0.0

### Major Changes

- 37b2ef1: **BREAKING:** Update VAZI types to match new backend response:

  - `VAZIOutfitItem` now has `id`, `title`, `price`, `imageUrl` (removed `garment_type`, `seller_id`, `seller_sti`, `seller_city`, `image_url`, `is_seed`, `final_score`, `listing_id`, `price_kes`)
  - `VAZIOutfit` now has `total_price`, `webm_url`, `mp4_url`, `has_video`, `item_count` (removed `total_price_kes`, `sellers_count`, `is_multi_city`, `assembled_at`)
  - Removed `GarmentType` and `GARMENT_TYPES` exports

## 0.30.0

### Minor Changes

- 8b85c83: Add `sdk.businesses` module for managing seller business entities:

  - `getMine()` — get all businesses owned by the current user (GET /listings/businesses/mine)
  - `getById(id)` — get a business by ID (GET /listings/businesses/:id)
  - `update(id, input)` — update a business (PUT /listings/businesses/:id)

  New exported types: `Business`, `UpdateBusinessInput`

## 0.29.0

### Minor Changes

- 797a2db: Add `business_id` to `CreateStoreInput` and `business_name` to `BecomeSellerInput` — links stores to business entities created during seller onboarding.

## 0.28.0

### Minor Changes

- 997cd2a: Add optional `logo_url` and `banner_url` to `CreateStoreInput` — allows passing store images during creation.

## 0.27.0

### Minor Changes

- 0d56e86: Add `sdk.auth.becomeSeller(input)` — upgrades the current user to a seller role (POST /auth/become-seller). Idempotent.

  New exported type: `BecomeSellerInput`

## 0.26.0

### Minor Changes

- 631507c: Add optional `store_id` to `OrderHistoryParams` — allows multi-store sellers to filter order history by store when using `sdk.orders.getHistory({ role: 'seller', store_id })`.

## 0.25.0

### Minor Changes

- f5e2384: Expand `Store` type with fields now returned by the backend:

  - Add `seller_id` — the store owner's user ID
  - Add `tagline`, `category` — store metadata fields
  - Add `city_id` — store's city reference
  - Add `is_verified` — store verification status
  - Add `updated_at` — last update timestamp
  - Add `sti_score` (optional) — seller's STI score (joined on getBySlug)

## 0.24.0

### Minor Changes

- f5f1b3a: Add `sdk.stores.getAnalytics(storeId, period?)` — get store analytics with revenue, orders breakdown, traffic sources, top listings, geography, and STI trend (GET /listings/stores/:storeId/analytics).

  New exported type: `StoreAnalytics`

## 0.23.0

### Minor Changes

- e4ad6d1: Add store settings to `sdk.stores`:

  - `getSettings(storeId)` — get full store settings (GET /listings/stores/:storeId/settings)
  - `updateSettings(storeId, input)` — partial update settings (PUT /listings/stores/:storeId/settings)

  New exported type: `StoreSettings`

  Also fixes duplicate type definitions in stores types file.

## 0.22.0

### Minor Changes

- 69c2478: Add store management methods to `sdk.stores`:

  - `update(storeId, input)` — update store details (PUT /listings/stores/:storeId)
  - `getStats(storeId)` — get store statistics (GET /listings/stores/:storeId/stats)

  New exported types: `UpdateStoreInput`, `StoreStats`

## 0.21.0

### Minor Changes

- 7e60d9f: Add store management to `sdk.stores`:

  - `getMyStores()` — get all stores owned by the authenticated user (GET /listings/stores/mine)
  - `create(input)` — create a new store (POST /listings/stores)

  New exported type: `CreateStoreInput`

## 0.20.1

### Patch Changes

- 7538302: Update `sendVerificationCode(email?)` and `verifyEmail(code, email?)` to support unauthenticated flows by accepting an optional email parameter.

## 0.20.0

### Minor Changes

- 5a0d2a3: Add email verification to `sdk.auth`:

  - `sendVerificationCode()` — send 6-digit code to user's email (POST /auth/verify-email/send)
  - `verifyEmail(code)` — confirm email with code (POST /auth/verify-email/confirm)
  - `UserProfile` now includes `email_verified: boolean`

## 0.19.0

### Minor Changes

- ec2f56b: Add `sdk.mailer` module for sending transactional emails via the notifications worker:

  - `send(template, input)` — POST /notify/email

  39 strongly-typed template names: `welcome`, `email-verification`, `password-reset`, `new-login`, `2fa-enabled`, `2fa-disabled`, `account-suspended`, `order-created`, `order-confirmed`, `order-shipped`, `order-delivered`, `order-cancelled`, `seller-new-order`, `seller-ship-reminder`, `payment-success`, `payment-failed`, `payout-complete`, `new-message`, `store-created`, `listing-sold`, `review-received`, `price-drop`, `weekly-digest`, `session-revoked`, `password-changed`, `linked-account-connected`, `seller-onboarding-complete`, `store-follower`, `listing-expired`, `vazi-outfit-match`, `seller-payout-failed`, `offer-received`, `offer-accepted`, `cart-abandoned`, `wishlist-back-in-stock`, `order-disputed`, `dispute-resolved`, `address-changed`, `payment-method-added`

  New exported types: `MailerTemplate`, `SendEmailInput`

## 0.18.1

### Patch Changes

- c78fe50: Add optional `remember` field to `EmailLoginInput` — controls refresh token TTL (180 days vs 7 days).

## 0.18.0

### Minor Changes

- c271f32: Add 2FA (TOTP) support:

  - `sdk.auth.login()` now returns `TwoFactorRequired` when 2FA is enabled
  - `sdk.auth.verify2FA(input)` — verify TOTP code during login (POST /auth/2fa/login)
  - `sdk.settings.setup2FA()` — get secret + QR URI (POST /auth/2fa/setup)
  - `sdk.settings.verify2FA(code)` — confirm setup, receive backup codes (POST /auth/2fa/verify)
  - `sdk.settings.disable2FA(code)` — disable 2FA (POST /auth/2fa/disable)

  New exported types: `TwoFactorRequired`, `Verify2FAInput`

## 0.17.0

### Minor Changes

- 2a3656d: Add `sdk.settings` module covering all user account settings:

  - **Profile**: `getProfile()`, `updateProfile(input)`
  - **Security**: `changePassword(input)`, `getSessions()`, `revokeSession(id)`
  - **Notification Prefs**: `getNotificationPrefs()`, `updateNotificationPref(channel, enabled)`
  - **Preferences**: `getPreferences()`, `updatePreferences(prefs)`
  - **Addresses**: `getAddresses()`, `addAddress(input)`, `updateAddress(id, input)`, `deleteAddress(id)`, `setDefaultAddress(id)`
  - **Payment Methods**: `getPaymentMethods()`, `addPaymentMethod(input)`, `deletePaymentMethod(id)`, `setDefaultPaymentMethod(id)`
  - **Linked Accounts**: `getLinkedAccounts()`, `linkAccount(provider, token)`, `unlinkAccount(provider)`

  Also adds optional `device` param to `EmailLoginInput` and `EmailRegisterInput` for session tracking.

  New exported types: `UpdateProfileInput`, `ChangePasswordInput`, `Session`, `NotificationPref`, `Address`, `AddAddressInput`, `PaymentMethod`, `AddPaymentMethodInput`, `PaymentMethodType`, `LinkedAccount`, `LinkedAccountProvider`

## 0.16.0

### Minor Changes

- 2588e72: Add `sdk.auth.completeOnboarding(input)` — completes the user onboarding flow (POST /auth/onboarding/complete).

  New exported type: `CompleteOnboardingInput`

## 0.15.0

### Minor Changes

- b22352e: Add Paystack support to `sdk.pay`:

  - `initMpesa(input)` — M-Pesa STK Push (alias for initiateStk)
  - `initPaystack(input)` — Paystack inline payment (POST /pay/paystack/init)

  New exported types: `MpesaInput`, `PaystackInput`, `PaystackInitResponse`

## 0.14.0

### Minor Changes

- f360689: Add `sdk.cart` module:

  - `list()` — get cart items (GET /listings/cart)
  - `add(listingId)` — add to cart (POST /listings/cart/:listingId)
  - `remove(listingId)` — remove from cart (DELETE /listings/cart/:listingId)
  - `checkout()` — create orders from cart grouped by store (POST /orders/checkout)

  New exported type: `CartItem`

## 0.13.0

### Minor Changes

- cb85f2e: Add search history to `sdk.search`:

  - `getHistory()` — get user's recent searches (GET /search/history)
  - `saveHistory(input)` — save a search query (POST /search/history)

  New exported types: `SearchHistoryItem`, `SaveSearchInput`

## 0.12.0

### Minor Changes

- 873d17e: Update `sdk.messages` for store-scoped inboxes:

  - `list(storeId?)` — optional `storeId` param to filter by store inbox
  - `getThread(partnerId, storeId?)` — optional `storeId` param for store context
  - `Conversation` type now includes `listing_title` field

## 0.11.0

### Minor Changes

- 8df05a4: Add `sdk.wishlists` module:

  - `list()` — get saved listings (GET /listings/wishlists)
  - `add(listingId)` — save a listing (POST /listings/wishlists/:listingId)
  - `remove(listingId)` — unsave a listing (DELETE /listings/wishlists/:listingId)

  New exported type: `WishlistListing`

## 0.10.0

### Minor Changes

- 26fb9e1: Add `sdk.listings.getSimilar(listingId, mode?)` — fetches up to 8 similar listings (GET /listings/:id/similar).

  New exported type: `SimilarListing`

## 0.9.1

### Patch Changes

- e171e73: - Fix `stores.getListings()` to use correct path `GET /listings/stores/:storeId/listings`
  - Add `store_id` (required) and `vazi_eligible` (optional) to `CreateListingInput`

## 0.9.0

### Minor Changes

- 93c6eb7: Add `sdk.reviews` module:

  - `list(storeId, page?)` — list store reviews with avg rating (GET /listings/stores/:storeId/reviews)
  - `create(storeId, input)` — create a review (POST /listings/stores/:storeId/reviews)

  New exported types: `Review`, `CreateReviewInput`

## 0.8.0

### Minor Changes

- 5ede442: Add `sdk.stores` module:

  - `getBySlug(slug)` — get store by URL slug (GET /listings/stores/:slug)
  - `follow(storeId)` — follow a store (POST /listings/stores/:storeId/follow)
  - `unfollow(storeId)` — unfollow a store (DELETE /listings/stores/:storeId/follow)
  - `getListings(storeId, page?)` — get store's listings (GET /listings?store_id=...)

  Add convenience methods to `sdk.listings`:

  - `feed(params?)` — browse listing feed with simplified params
  - `get(id)` — alias for getById
  - `search(params)` — full-text search with filters

  New exported types: `Store`, `SubscriptionTier`

## 0.7.0

### Minor Changes

- fd81e62: Add `sdk.notifications` module:

  - `list(page?)` — list paginated notifications with unread count (GET /notify/notifications)
  - `markRead(ids?)` — mark specific or all notifications as read (POST /notify/notifications/read)

  New exported types: `Notification`, `NotificationType`

## 0.6.0

### Minor Changes

- cf95d40: Add `sdk.messages` module for in-app messaging:

  - `list()` — list all conversations (GET /notify/messages)
  - `getThread(partnerId)` — get message thread with a partner (GET /notify/messages/:partnerId)
  - `send(input)` — send a message (POST /notify/messages)

  New exported types: `Conversation`, `Message`, `SendMessageInput`

## 0.5.0

### Minor Changes

- dbcd56a: Add `sdk.auth.me()` method to fetch the current authenticated user's profile (GET /auth/me).

  New exported type: `UserProfile`

## 0.4.0

### Minor Changes

- 45f9211: Add password reset flow to auth module:

  - `forgotPassword({ email })` — sends a password reset link to the given email (POST /auth/forgot-password)
  - `resetPassword({ token, password })` — resets the password using the token from the reset email (POST /auth/reset-password)

  New exported types: `ForgotPasswordInput`, `ResetPasswordInput`

## 0.3.0

### Minor Changes

- 6bf553c: Align all module methods with the SDK contract:

  - **auth**: `refresh()` and `logout()` now accept `{ refresh_token }` object input
  - **listings**: `getById()` returns `Listing & { images: ListingImage[] }`, `updateStatus()` returns `{ ok, status }`, `PresignImageResponse` uses `r2_key`
  - **search**: Renamed `search()` → `query()`, `getTrending()` → `trending(params?)`
  - **orders**: `getById()` returns `Order & { events: OrderEvent[] }`, `transition()` returns `{ ok, status }`
  - **pay**: Renamed `initiateStkPush()` → `initiateStk()`
  - **vazi**: Renamed `completeOutfit()` → `getCompleteLook()`
  - **client**: Added `getToken()` utility method

## 0.2.0

### Minor Changes

- 096b260: Initial release of the fully isomorphic TypeScript SDK for the Mitumba marketplace platform!

  Includes:

  - Dual-mode Authentication (Email/Password & OTP)
  - Listings Management & Feeds
  - AI-powered Search
  - Orders and Checkout Flows
  - M-Pesa STK Push Integration
  - Vazi AI Outfit Engine
  - Automatic Token Rotation
  - Exponential Backoff & Request Cancellation
