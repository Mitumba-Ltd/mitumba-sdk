---
'@mitumba/sdk': minor
---

Three additive fields for apps that take their words and forms from the market's data.

- `PayoutMethodOption.input` (`phone`, `short_code`, `paybill` or `bank`) and `label_prefix`: what a payout method asks for, so a form is built from `payoutDestinations.get(...).methods` instead of method ids.
- `AdminIdentityCheck.name_check.source_label`: what the market's rules call the source of a payout name check; `source` is now an open string id.
- `ServiceUpdateInput.market_code`: the market whose region a county service update names.
