---
'@mitumba/sdk': minor
---

`stores.getMyStores` and `wholesale.myStores` rows carry `figures: ShopFigures`: `orders_to_handle`, `unread_threads`, `drafts`, `money_coming` (`MoneyComing[]`, one entry per currency in minor units), `quotes_to_answer` and `needs_attention`. Each figure is `null` when the caller's role in that shop may not open that section. New types `ShopFigures` and `MoneyComing`; `StoreMembershipFields` and `MyWholesaleStore` gain `figures`. Adopt it after the server that sends `figures` is deployed.
