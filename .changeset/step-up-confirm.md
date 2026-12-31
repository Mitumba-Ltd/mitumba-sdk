---
'@mitumba/sdk': minor
---

Add `sdk.stepUp.confirm(actionId)`: opens the app's step-up sheet now for a session-tier change that is not itself a request to the server (for example turning on the app lock). The grant is kept in memory for the session requests that follow; closing the sheet rejects with `StepUpCancelledError`.
