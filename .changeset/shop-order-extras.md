---
'@mitumba/sdk': minor
---

The shop's view of an order (`orders.getById`) has `payment` (how the buyer paid), `commission_rate`, `payout_to` (where the shop's payouts go, masked), `pickup_point` (where the parcel is handed over, with its opening hours) and `handed_over_at`, each `null` when not known.
