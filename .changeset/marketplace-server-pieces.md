---
'@mitumba/sdk': minor
---

Server pieces for the marketplace screens. `Notification.image`; `CrossBorderGroup.lines` (`CrossBorderLine`: the seller's and the buyer's amount of each cart line, the buyer amounts summing exactly to the quote's converted total); `SearchSuggestion.rating` and `.reply_time` on shop suggestions; `Store.listing_count` on the shop page; a `description` (English and Kiswahili) on category menu sections and items, with `CATEGORY_MENU_SECTION_DESCRIPTIONS`; `wholesale.listWholesalers(params?)` (`GET /listings/wholesale/wholesalers`) with `WholesalerList`, `WholesalerListItem` and `WholesalerListParams`. Closes #625.
