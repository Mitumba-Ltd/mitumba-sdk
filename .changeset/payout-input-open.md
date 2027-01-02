---
'@mitumba/sdk': minor
---

Payouts: `AddPayoutDestinationInput` accepts any method id a market offers (an open member beside the four known shapes), with whichever fields the method asks for; the server still validates them. `BALE_BUYER_PROFILE_FROM_KES` is deprecated: read the threshold from the `from`, `from_minor` and `currency` of a `buyer_profile_required` refusal. The value is unchanged until the next major removes it. Issues #587 and #588.
