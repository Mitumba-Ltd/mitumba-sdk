---
'@mitumba/sdk': minor
---

- `wholesale.requestQuotes`, `myQuoteRequests`, `quoteRequest`, `cancelQuoteRequest` and `acceptQuote` (buyer), and `quoteRequestsForStore`, `sendQuote` and `declineQuoteRequest` (wholesale store team), for `/listings/bale-requests`, `/listings/bale-quotes/:id/accept` and `/listings/wholesale/requests`.
- `acceptQuote` answers `BaleQuoteTerms` and places no order; `CreateBaleOrderInput` gains `quote_id` to place the order from a quote.
- Types: `BaleQuoteRequest`, `BaleQuoteRequestDetail`, `BaleQuote`, `BaleQuoteForBuyer`, `BaleQuoteTerms`, `StoreBaleQuoteRequest`, `CreateBaleQuoteRequestInput`, `SendBaleQuoteInput`, `StoreBaleQuoteRequestsParams` and their status unions.
