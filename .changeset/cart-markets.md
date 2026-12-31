---
'@mitumba/sdk': minor
---

Cart lines carry their market: `CartItem.market_code`, `currency_code` and `market_orderable`. `cartGroupsByMarket(items)` groups a cart into one group per market, each with the `listing_ids` to pass to `checkouts.create` (one checkout per market).
