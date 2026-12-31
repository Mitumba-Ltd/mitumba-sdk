---
'@mitumba/sdk': minor
---

Add `listings.getStatuses(ids)`: whether listings are still on sale, by id (1 to 50), from the public `GET /v1/public/listings/status?ids=` (no sign-in, cacheable for a minute). Types `ListingStatusList` and `ListingSaleState` (`available`, `sold`, `unavailable`); `ListingsModule.STATUS_MAX_IDS`.
