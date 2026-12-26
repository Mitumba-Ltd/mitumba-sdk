---
'@mitumba/sdk': minor
---

`wholesale.myBales()` returns `{ data, low_stock_threshold }`, and each bale (new type `MyBale`, a `Bale`) has `cover_image_url`, `order_count` (paid orders, finished or open), `open_order_count` and `low_stock` (on sale with at least 1 and at most `low_stock_threshold` available). New types `MyBale` and `MyBalesResult`. Public bale lists and the bale detail are unchanged.
