---
'@mitumba/sdk': minor
---

Add the category strip of bales to search.

- `SearchResponse.wholesale_strip` (`GET /search`): `{ category_id, bales, placement: 'search_category' } | null`, optional. `bales` holds up to 8 `SearchWholesaleHit` cards. Present on the first page of a query with no bulk words that `understood.category` resolves to a retail category; null otherwise. New type `SearchWholesaleStrip`.
- `WholesalePlacements.search_category: boolean` (`GET /listings/wholesale/placements`).
