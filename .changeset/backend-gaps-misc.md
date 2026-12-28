---
'@mitumba/sdk': minor
---

Add `stores.getAuditLog` and `wholesale.getAuditLog` cursor paging (`cursor`, `limit`, `next_cursor`) with `actor_id` and `action` filters, `getAuditActions` for the kinds of change in a shop's log, `stores.getRecentCategories` for the category picker's recent row, `subcategory_count` on category tree nodes, and the typed brand and model contract on listing `attributes`. `SearchResult` documents `market_code` and `market_orderable`.
