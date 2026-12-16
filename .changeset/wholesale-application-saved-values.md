---
'@mitumba/sdk': minor
---

`WholesaleApplication` now types the saved `store`, `depots` and `proof_document_ids`, which the listings API already returns from `onboarding.get()`, `saveWholesale` and `submitWholesale`. A client can reopen the store, depot and proof parts of an application in a new session. The type of `SaveWholesaleResult` gains the three fields too. Also repairs two doc comments on `NameCheck` and `PayoutNameCheckResult`.
