---
'@mitumba/sdk': minor
---

Pop-up alerts: `notifications.listFlashes(surface)` and `notifications.resolveFlash(id, { answer, surface })`. App approval (2FA method `app`): `appApproval.start`, `wait`, `pending`, `answer`, `listDevices`, `registerDevice`, `removeDevice`, `removeThisDevice`, `enable`, and `approverMessages` for what a device signs. `TWO_FACTOR_METHOD_TYPES` gains `app`; `AdminAuthStrength` gains `app_approval`. Admin service updates: `listServiceUpdates`, `createServiceUpdate`, `testServiceUpdate`, `approveServiceUpdate`, `rejectServiceUpdate`, `endServiceUpdate`.
