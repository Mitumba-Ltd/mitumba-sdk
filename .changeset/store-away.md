---
'@mitumba/sdk': minor
---

Away mode, and shops that take no orders.

- `stores.getAway(storeId)`, `stores.setAway(storeId, until)` and `stores.returnFromAway(storeId)` read, set and clear a shop's away state (`StoreAway`). Going away needs no open orders (`409 store_has_open_orders`, `body.open_orders`) and a return date at most 30 days ahead (`400 invalid_away_date`). The shop comes back by itself on that date.
- `Store` gains optional `accepting_orders`, `away_until` and `paused_until`. `Listing` gains optional `store_accepting_orders`, `store_away_until` and `store_paused_until`. `CartItem` gains optional `store_accepting_orders`, `store_away_until` and `store_paused_until`.
- `CartLineAvailability` gains `shop_away`: the line is on sale, but its shop is away or paused. `cartLineAvailability` returns it, and `partitionCart` treats such a line as unavailable.
- Adding to the cart and checkout answer `409 store_away` or `store_paused` for such a shop. `shopsNotTakingOrders(error)` reads which shops, why, and until when.
- New exports: `StoreAway`, `shopsNotTakingOrders`, `ShopNotTakingOrders`.
