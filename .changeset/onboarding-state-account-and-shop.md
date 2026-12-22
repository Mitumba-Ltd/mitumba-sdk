---
'@mitumba/sdk': minor
---

`OnboardingState` (from `onboarding.get()`) has two optional fields. `account` is `{ display_name: string | null; county: string | null }`, with `county` as a display name such as "Kisumu". `shop` is `{ kind: 'retail' | 'wholesale'; name: string; listing_count: number } | null`, the shop the caller owns and its active listings (retail) or active bales (wholesale). The new `OnboardingAccount` and `OnboardingShop` types are exported. Existing fields are unchanged.
