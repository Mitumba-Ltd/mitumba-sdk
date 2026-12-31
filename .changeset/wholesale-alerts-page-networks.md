---
'@mitumba/sdk': minor
---

Wholesale: saved bale alerts (`wholesale.listBaleAlerts`, `createBaleAlert`, `updateBaleAlert`, `removeBaleAlert`, `markBaleAlertsSeen`, `getBaleAlertBales`; types `BaleAlert`, `BaleAlertInput`, `BaleAlertList`, `BaleAlertCriteria`), a wholesaler's public page (`wholesale.getWholesalerBySlug`, `WholesalerPage`), and `Bale.pieces_min` and `pieces_max` (the range of pieces over its variants on sale, for a card). Payments: `Market.payments.networks` lists the networks a person can save as a payment method (`MarketPaymentNetwork`: `id`, `label`, `mark`, `detail` of `phone` or `till`), and `settings.addPaymentMethod` accepts `{ network, label, detail }` for one of them (errors `unknown_network`, `invalid_phone`, `invalid_till`); `PaymentMethod` gains `network`, `market_code` and `phone`, and the `mobile_money` type.
