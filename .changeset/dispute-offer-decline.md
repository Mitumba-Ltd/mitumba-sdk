---
'@mitumba/sdk': minor
---

Disputes: `disputes.declineOffer(disputeId, input?, options?)` now takes an optional `{ reason?, note? }` (`DeclineDisputeOfferInput`, `DISPUTE_OFFER_DECLINE_REASONS`); the request options move to the third argument. A decline keeps the dispute open, so the shop may revise once with the new `disputes.reviseOffer(disputeId, { kind, amount?, note? })`. `DisputeOffer` gains optional `decline_reason`, `decline_note`, `revised` and `revisable`. Issue #581.
