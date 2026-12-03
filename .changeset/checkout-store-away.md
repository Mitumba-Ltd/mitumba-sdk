---
'@mitumba/sdk': minor
---

`CheckoutRefusal` gains `{ error: 'store_away', stores: [{ store_id, reason, until }] }`: a shop in the cart is away, or paused after cancellations. `checkoutRefusal` returns it.
