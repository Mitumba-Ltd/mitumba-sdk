---
'@mitumba/sdk': minor
---

Buyer returns. `orders.getReturnOptions(orderId)` says what can be returned from an order, with each line's refund and verdict and the shop's window (3, 7 or 14 days from delivery); `orders.createReturn`, `orders.listReturns`, `orders.getReturn` and `orders.cancelReturn` are the buyer's side (reasons `wrong_item`, `damaged`, `not_as_described`, `size`, `changed_mind`; up to 5 photos as private document ids); `orders.listShopReturns`, `orders.respondToReturn` and `orders.markReturnReceived` are the shop's. Types `Return`, `ReturnOptions`, `ReturnsPage`, `ReturnAnswer`, `ReturnStatus`, `ReturnReason`, `ReturnVerdict`, `CreateReturnInput`, `RespondToReturnInput`, `ListReturnsParams`. A return becomes `refund_pending` (the hand-off to refunds) once the shop has the piece; nothing here moves money.
