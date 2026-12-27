---
'@mitumba/sdk': minor
---

Say why a session ended. When a device was signed out from another one, the token refresh is refused with `session_revoked` and the client throws `APIError` with `code: 'session_revoked'` (instead of `session_expired`), carrying `device`, `ended_at` and `ended_by_device` in `error.body`. `onAuthExpired` is now called with a `SessionEnded` argument when there is a reason and with none otherwise, so an existing handler keeps working. New type `SessionEnded` and `isSessionEnded(error)` to narrow a caught error. A device that signs itself out, a logout and any other refusal keep `session_expired`. Adopt it after the auth worker that sends `session_revoked` is deployed.
