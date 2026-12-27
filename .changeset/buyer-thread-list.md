---
'@mitumba/sdk': minor
---

Add `sdk.messages.listBuyerThreads({ filter, q, cursor, limit })` (`GET /notify/v2/inboxes/buyer/threads`): every thread of the signed-in buyer across all shops, one item per thread with its `shop`, newest activity first, with tab counts and the unread total, and the `ListBuyerThreadsParams`, `BuyerThreadItem`, `BuyerThreadShop` and `BuyerThreadPage` types. `ui-request: buyer-thread-list`
