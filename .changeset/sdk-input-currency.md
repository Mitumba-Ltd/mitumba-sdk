---
'@mitumba/sdk': minor
---

`currency` on the price inputs: `LegacyCreateBaleInput`, `UpdateBaleInput` and `SendBaleQuoteInput` take an optional `currency` beside `price_minor` / `unit_minor` (Mitumba-Ltd/mitumba-sdk#550). When sent it must be the shop's own currency.
