---
'@mitumba/sdk': minor
---

Add `sdk.messages.listStoreThreads(storeId, { filter, q, cursor, limit })` (`GET /notify/v2/inboxes/stores/:storeId/threads`): every thread of a shop, one item per thread, newest activity first, with tab counts and the unread total, and the `ListStoreThreadsParams`, `StoreThreadFilter`, `StoreThreadItem`, `StoreThreadBuyer`, `StoreThreadCounts` and `StoreThreadPage` types. The buyer's `avatar_url` is now filled on conversation, thread and message reads. `ui-request: store-thread-list`
