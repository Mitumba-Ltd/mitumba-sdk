---
'@mitumba/sdk': minor
---

Add category suggestions, listing moderation with variants, seller's choice notes and search console methods.

- `listings.suggestCategory(input)` (`POST /listings/category-suggestions`) and `listings.categorySuggestions(storeId)` (`GET /listings/category-suggestions`).
- `admin.listCategorySuggestions(status?)` and `admin.decideCategorySuggestion(id, input)`.
- `admin.getModerationListing(id)` (`GET /admin/listings/:id`) and `admin.removeOptionValuePhoto(listingId, valueId, reason)`.
- `admin.listSearchSynonyms()`, `saveSearchSynonym(input)`, `deleteSearchSynonym(term)`, `getSearchRanking()`, `saveSearchRanking(weights)` and `getSearchReport(days?)`.
- `orders.recordSent(orderId, itemId, note)` (`PUT /orders/:id/items/:itemId/sent`).
- Types: `CategorySuggestionStatus`, `CategorySuggestion`, `AdminCategorySuggestion`, `SuggestCategoryInput`, `DecideCategorySuggestionInput`, `ModerationListing`, `SearchSynonym`, `SearchRankingWeights`, `SearchRanking`, `SearchReport`, `SearchReportQuery`, `RecordSentResult`.
- `OrderItem` gains `sent_note: string | null`, and on the shop's view `id` and `sellers_choice`.
