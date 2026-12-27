---
'@mitumba/sdk': minor
---

Say whether a market takes orders yet. `Listing.market_code` and `Listing.market_orderable` are on every listing read (detail, feed, trending, for-you, similar, a shop's listings), and `Store.market_orderable` is on `stores.getBySlug`: `false` when the market is not active in the market registry, so a client can show "not orderable here yet" and not offer Add to cart or Buy now. The server also refuses: `cart.addLine` rejects with 409 `market_not_active` (or 422 `market_unresolved`). Both fields are absent from a server that predates them; treat absent as orderable, the server still refuses.
