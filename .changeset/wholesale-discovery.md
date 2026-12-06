---
"@mitumba/sdk": minor
---

Where bales are found:
- `wholesale.placements`, `buyerProfile`, `saveBuyerProfile` and `restock`.
- `SearchResponse.wholesale`: bales for a query with bulk words.
- `BALE_BUYER_PROFILE_FROM_KES`: the bale order total that needs a business buyer profile. `createBaleOrder` answers `409 buyer_profile_required` without one.
