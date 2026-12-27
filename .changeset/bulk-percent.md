---
'@mitumba/sdk': minor
---

`stores.bulkUpdateListings` can reprice by a percent: `percent` (whole, -90 to 100, not 0; not with `price` or `status`) and `round_to` (one of the market's rounding steps, default 1). Each `BulkUpdateListingResult` has `old_price` and `new_price`, and `BulkUpdateListingsResult` has `skipped`, `percent`, `round_to` and `floor` (the market's lowest live price). A piece that cannot be repriced is skipped, not clamped, with `under_floor`, `over_maximum`, `unpriced`, `unchanged`, `use_variants`, `listing_immutable` or `not_found`. `ui-request: bulk-percent`
