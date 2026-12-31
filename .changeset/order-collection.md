---
'@mitumba/sdk': minor
---

Add `wholesale.setOrderCollection(orderId, { starts_at, ends_at })` and `wholesale.clearOrderCollection(orderId)`: when a bale order is collected from the depot. `BaleOrder.collection` (`BaleOrderCollection | null`) carries the slot on the buyer's and the store's order reads.
