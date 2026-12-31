---
'@mitumba/sdk': minor
---

Search: `search.suggest` takes `{ q, market }` and returns `shop` suggestions (with `city`, `listing_count`, `logo_url`) of that market, and a `listing_count` on each category; `SearchResponse` gains `close_matches` and `did_you_mean` on an empty first page; `Collection` gains `listing_count` in `search.collections`.
