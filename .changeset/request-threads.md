---
'@mitumba/sdk': minor
---

Add the request threads of a restock quote request: `wholesale.listRequestThreads`, `getRequestThread`, `listRequestMessages`, `sendRequestMessage` (with an idempotency key, and `bale_id` to ask about a bale) and `markRequestThreadRead`, for the buyer or, with `wholesale_store_id`, for a wholesale store, with the `QuoteThread*` types. A thread's lines carry quote cards (`quote`), system lines (`event_type`, `event_payload`) and bale cards. `BaleQuoteRequest` gains `seen_by`, `last_activity_at`, `last_line` and `unread_count`; `BaleQuoteRequestDetail` gains `events` and a thread, last line and unread count per wholesaler; each quote's store carries `sti_score` and `county`; `StoreBaleQuoteRequest` gains `thread_id`, `last_activity_at`, `last_line` and `unread_count`; `BuyerThreadPage` gains `restock`.
