---
'@mitumba/sdk': minor
---

Disputes: the shop's structured offer and the buyer's answer. `disputes.respond` accepts `offer` (`{ kind: 'refund' | 'partial_refund', amount?, note? }`) with a contest; `disputes.acceptOffer` and `disputes.declineOffer` answer it (both idempotent; types `DisputeOffer`, `DisputeOfferAnswer`, `DisputeOfferKind`); `Dispute.offer` carries the offer and its answer. Orders: `Order` gains `store_id`, `store_name` and `store_slug`, and each `orders.history` row carries the shop's name and slug.
