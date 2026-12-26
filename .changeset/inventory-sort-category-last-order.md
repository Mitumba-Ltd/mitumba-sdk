---
'@mitumba/sdk': minor
---

`stores.getInventory` takes `sort` (`recent` the default, `newest`, `price_asc`, `price_desc`, `name`; new type `InventorySort`), and each `InventoryItem` has `category_name` (the name of `category_id`) and `last_order_at` (when the newest paid order holding the piece was placed, or `null`). Without `sort` the order is unchanged.
