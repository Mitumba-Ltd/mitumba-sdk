---
'@mitumba/sdk': minor
---

Each bale in `wholesale.restock()` has `fit` (`RestockFit`: the shop's own sold pieces in the matching category, `sold` and `median_days`, or `null`) and `place` (the wholesaler's depot and county, e.g. `Gikomba, Nairobi`, or `null`). `RestockList.data` is now `RestockBale[]`, which extends `BaleFeedItem`.
