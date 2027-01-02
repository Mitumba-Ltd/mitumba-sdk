---
'@mitumba/sdk': minor
---

Dispute, review and order contract types.

- `disputes.listForOrder(orderId)` returns every case of an order, newest first (`DisputeList`). `Dispute` carries `version`, and each event an `id`, an `ordinal` and a closed `action` (`DISPUTE_EVENT_ACTIONS`). Every dispute mutation answer carries `dispute`, the record after the write (`DisputeMutationAnswer`). `raise`, `addEvidence`, `respond`, `escalate` and `withdraw` take `idempotencyKey` in their options. New errors: `409 case_under_review`, `409 dispute_already_reported`, `422 contest_needs_substance`.
- `reviews.getReviewableOrders` also returns `orders`, every order of the caller with the shop and a `reason` (`REVIEW_REASONS`). `getMyOrderReview` carries `reason`. `review_not_allowed` carries `reason`. `Review` has `version`, and `store_id`, `buyer_id` and `order_id` are optional and deprecated: the public list no longer returns them.
- `Order` carries `delivery_stage` (`DELIVERY_STAGES`) and, for the buyer, `payment_state` (`PAYMENT_STATES`).
