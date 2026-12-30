---
'@mitumba/sdk': minor
---

Add `search.savedSearches.list`, `create`, `update` and `remove`: a signed-in buyer's saved searches (words, filters, alerts on or off, the count of pieces listed since the search was opened). `create` answers `already_saved` for the same words and filters. `404 market_not_found` and `409 saved_search_limit` (30 per market) are the new errors.
