---
'@mitumba/sdk': minor
---

`OnboardingState.payout_destination` (new type `OnboardingPayoutDestination`): where payouts go, the shop's default destination (or the one about to become it) as `{ method, method_name, label, state }` with a masked label, `state` `cooling_off` while it is not yet usable; `null` before one is added. Optional in the type so a build against an older backend still types.
