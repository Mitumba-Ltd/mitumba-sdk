---
'@mitumba/sdk': minor
---

Logistics: `logistics.quoteBaskets(input)` prices delivery for each shop basket (`POST /logistics/basket-quotes`), with `cross_border: true` for shops in other markets than the delivery market (new `QuoteBasketsInput`, `QuoteBasketsResponse`, `BasketQuoteResult`, `BasketQuoteOption`, `BasketQuoteHub`, `BasketQuoteDestination`, `BasketUnavailableReason`, `LogisticsMoney`).

Admin: a currency beside the amounts the console reads. `AdminPayoutItem.currency_code`, `AdminOrderListItem.currency_code`, `AdminOrderDetail.currency_code`, `Dispute.currency_code`, and on `SystemStats` `currency_code` (null when revenue spans several currencies) and `revenue_by_currency`. All optional, so older servers still type-check.
