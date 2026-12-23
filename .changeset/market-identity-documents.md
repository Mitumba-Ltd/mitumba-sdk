---
'@mitumba/sdk': minor
---

`Market` (from `markets.list()`) has an optional `identity_documents` field: `{ id: IdentityDocumentType; label: string }[]`, the identity documents the market accepts in display order. `id` is the `document_type` to send when starting an identity check; `label` is display text (for example "National ID"). The new `MarketIdentityDocument` type is exported. Existing fields are unchanged.
