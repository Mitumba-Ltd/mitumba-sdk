---
'@mitumba/sdk': minor
---

Add `sdk.stepUp`: a pluggable step-up handler (`config.stepUp` or `sdk.stepUp.setHandler`). A request refused with `403 step_up_required` (now carrying a typed `requirement`) calls the app's handler, then is retried once with the grant it returns, so the person never leaves the page. Adds `methods`, `start`, `verify`, `revoke` and `clear`, `StepUpCancelledError`, `isStepUpCancelled`, `stepUpRequirementOf`, `STEP_UP_GRANT_HEADER` and the step-up types. Grants are held in memory only. `RequestOptions.stepUp = false` returns the raw error.

Closes #512
