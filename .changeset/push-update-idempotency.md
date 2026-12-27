---
'@mitumba/sdk': minor
---

Add `push.registerDevice`, `push.unregisterDevice` and `push.reply` (phone pushes and Reply from a notification), `app.updatePolicy` (minimum and latest app version, store URL and message per app and platform), and safe offline writes: `RequestOptions.idempotencyKey` and `ifMatch`, `createIdempotencyKey()`, `UpdateListingInput.base_updated_at`, and the guards `isIdempotencyKeyReused`, `isIdempotencyInProgress` and `isStaleListingEdit`.
