---
'@mitumba/sdk': minor
---

New `stores.bulkUpdateListings(storeId, { listing_ids, status?, price? })`: change the status and/or price of up to 50 pieces in one request (`POST /listings/stores/:id/listings/bulk`). Each piece is decided on its own by the rules of `listings.update` and `listings.updateStatus`, so one refusal does not block the others; the result lists every piece in order with `ok`, the new `status` or an `error` code (new types `BulkUpdateListingsInput`, `BulkUpdateListingResult`, `BulkUpdateListingsResult`). Needs `store:listings.manage`.
