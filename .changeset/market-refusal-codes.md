---
'@mitumba/sdk': minor
---

Documents the `market_unresolved` (422) and `market_not_supported` (409) error codes. New types `MarketRefusalCode` and `MarketRefusal` (from `./types/markets`), `PhoneRegisterMarketRefusal` (auth), `OnboardingMarketRefusal` (onboarding), and `CheckoutRefusal` gains `{ error: MarketRefusalCode }`. Additive: no existing type changes. A server answers `market_unresolved` instead of assuming a market when it cannot tell which one a request belongs to.
