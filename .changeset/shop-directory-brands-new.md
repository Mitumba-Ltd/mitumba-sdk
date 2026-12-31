---
'@mitumba/sdk': minor
---

Add `stores.list({ market?, q?, city?, sort?, page?, page_size? })`: the shop directory, with the market's cities and their shop counts for city chips (`ShopDirectoryPage`, `ShopDirectoryEntry`, `ShopDirectoryCity`, `ShopDirectoryParams`). Add `listings.getBrands({ market?, letter? })` (the brands that have pieces on sale, with counts and the index letters; `BrandIndex`) and `listings.getByBrand(slug, params?)` (the feed filtered to one brand). `ListingsFeedParams` gains `market`, `since`, `until` (ISO date or time, bounding the day a piece was listed), `size` (one label or several, matched without regard to case) and `sort: 'newest'` (strictly newest first by `created_at`).
