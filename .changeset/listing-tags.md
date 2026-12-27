---
'@mitumba/sdk': minor
---

Add `tags` to listings: `tags?: string[]` on `CreateListingInput`, `CreateDraftInput` and `UpdateListingInput` (up to 10, trimmed, lower-case, 30 characters each; on an edit they replace the piece's tags and `[]` clears them), `tags` on the listing detail and on `InventoryItem`, and `normalizeListingTags(values)` with `MAX_LISTING_TAGS` and `MAX_LISTING_TAG_LENGTH` to apply the same rules on a client. `ui-request: listing-tags`
