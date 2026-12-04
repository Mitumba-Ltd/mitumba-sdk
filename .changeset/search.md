---
'@mitumba/sdk': minor
---

Search that understands the query: `search.query` returns `SearchResponse` with `understood`, `corrected`, `relaxed`, `facets` and `search_id`, takes `size`, `ignore` and `exact`, and `q` is optional with filters. Results carry `swatches` and the matching variant (`match`). New: `search.suggest`, `search.click` and `understoodChips`.
