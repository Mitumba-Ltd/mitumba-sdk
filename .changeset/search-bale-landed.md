---
'@mitumba/sdk': minor
---

- `SearchWholesaleHit` (the cards of `SearchResponse.wholesale` and `SearchResponse.wholesale_strip`) gains an optional `landed?: BaleLandedPrice | null`: the delivered price per kg to the signed-in caller's default address county, null when it is not known.
