---
'@mitumba/sdk': minor
---

Wholesale store settings and the shop history: `stores.getShopHistory` (was the account on a team, the team it last left, the shops it closed), and `wholesale.getAway`, `setAway` and `returnFromAway` (away mode: a store that is away takes no new bale orders, 409 `store_away`), `wholesale.uploadLogo`, and import origins as ISO 3166-1 codes with one shared list and name map (`ORIGIN_COUNTRIES`, `originName`, `originNames`, `readOrigins`, `originOptions`, `isOriginCode`, `MAX_ORIGINS`). `WholesaleStore.origins` and `SaveWholesaleStoreInput.origins` are codes; an unknown code answers 400 `invalid_origin`. The leave routes are documented with their error codes.
