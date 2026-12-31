---
'@mitumba/sdk': minor
---

Add counter-offers on restock quotes, one per side, each open 24 hours: `wholesale.counterQuote`, `acceptCounter` and `declineCounter` for the buyer; `acceptBuyerCounter`, `declineBuyerCounter` and `counterBuyerCounter` for the wholesale store. New types `BaleQuoteCounter`, `BaleQuoteCounterInput`, `AcceptedBaleQuoteCounter`, `BaleQuoteCounterCard` and `BaleQuoteCounterStatus`. The request reads carry `counters`, `can_counter` and `counter_to_answer`; a `counter.*` thread line carries `counter`; `QuoteThreadEventType` gains `counter.offered`, `counter.accepted`, `counter.declined` and `counter.expired`.
