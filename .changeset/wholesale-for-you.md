---
'@mitumba/sdk': minor
---

- `wholesale.forYou()` (`GET /listings/wholesale/for-you`, authenticated): `{ show, reasons, bales }`. `reasons` is a list of `'business_buyer' | 'bale_orders' | 'seller' | 'similar_purchases' | 'follows_wholesaler'`; `bales` holds up to 8 `SearchWholesaleHit` cards. Errors: `401 unauthorized`. New types `WholesaleForYou` and `WholesaleForYouReason`.
- `WholesalePlacements.home_intent: boolean` (`GET /listings/wholesale/placements`).
