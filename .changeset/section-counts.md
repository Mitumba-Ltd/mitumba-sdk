---
'@mitumba/sdk': minor
---

New `stores.getSectionCounts(kind, storeId)` (`GET /listings/shops/:kind/:storeId/counts`): what waits in each section of one shop in a single call, for an All sections hub and a dock. Answers `SectionCounts`: `orders` (`to_handle` and `by_holder` for shop, courier, buyer and mitumba), `unread_threads`, `drafts`, `quotes_to_answer`, `collections_today` and `as_of`; each figure is `null` when the role may not open that section or it does not exist in that mode. The answer may be reused for 15 seconds. New types `SectionCounts` and `SectionHolder`. Adopt it after the server that serves the route is deployed.
