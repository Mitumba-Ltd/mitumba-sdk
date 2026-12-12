---
'@mitumba/sdk': minor
---

- New type `BaleLandedPrice` (`{ per_kg_kes, freight_kes, county_name }`): the delivered price per kg of a bale or variant to the signed-in caller's default address county.
- `Bale` (and so `BaleDetail`, `BaleFeedItem` and the `RestockList` entries) and `BaleVariant` gain `landed: BaleLandedPrice | null`. `WholesaleForYou.bales` is now `WholesaleForYouBale[]` (a search card plus `landed`).
- The wholesale feed query's `sort` accepts `'landed'`: cheapest delivered price per kg first among the newest 100 bales where the caller's county is known, otherwise the newest first.
