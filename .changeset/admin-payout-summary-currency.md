---
'@mitumba/sdk': minor
---

Admin: `PendingPayoutApproval.currency_code`, and `admin.getPayoutSummary()` now returns `AdminPayoutSummary`, which adds `currency_code` (the one currency of the sums, or null) and `currencies`. Optional fields, additive.
