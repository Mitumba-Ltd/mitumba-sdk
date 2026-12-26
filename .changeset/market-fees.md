---
'@mitumba/sdk': minor
---

`sdk.markets.fees(code)` (new types `MarketFeesResponse` and `MarketCommissionSchedule`): what a seller is charged in a market, from `GET /markets/:code/fees`. It returns the retail and bale commission (`rate_bps`, `fixed_minor`, `fixed_max_rate_bps`, `cap_minor`) and VAT in basis points and minor units, so a terms screen can state the fee without a constant of its own. Public; a market without a fee configuration rejects with a 404.
