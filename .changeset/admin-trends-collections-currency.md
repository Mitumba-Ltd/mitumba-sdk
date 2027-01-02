---
'@mitumba/sdk': minor
---

Admin trends and collections name their currency. `getStatsTimeseries` takes an optional `market` and its points may carry `currency_code` (`StatsTimeseriesPoint`). `AdminCollection` and `CreateCollectionInput` gain an optional `market_code`, the market whose currency `min_price` and `max_price` are in. All fields are optional: a client that ignores them keeps working.
