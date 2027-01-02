---
'@mitumba/sdk': minor
---

Audience tabs and shop service figures. `ListingsFeedParams.for` and `SearchParams.for` (an `AudienceTab`: all, women, men, kids, home, bales), `SearchFacets.for` (results per tab), `listings.getAudienceCounts()` and the constants `AUDIENCE_SEARCH_TABS` and `AUDIENCE_SEARCH_TAB_LABELS` (English and Kiswahili). `rating` (`StoreRating`) and `reply_time` (`StoreReplyTime`, a `ReplyTimeBucket` with English and Kiswahili words) on `Store`, `FollowedStore` and `ShopDirectoryEntry`, null with too little data; `REPLY_TIME_BUCKETS` and `REPLY_TIME_LABELS`. Closes #619.
