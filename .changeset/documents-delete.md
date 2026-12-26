---
'@mitumba/sdk': minor
---

New `documents.delete(documentId)`: deletes a private document the signed-in user uploaded (`DELETE /listings/documents/:id`) and resolves `{ ok: true }`. It answers `404` for a document that is not the caller's, `409 document_locked` when a decision rests on it (dispute evidence already attached, a document on file for verification, a verification photo of an application that has been sent), and `503 documents_unavailable` when nothing could be removed.
