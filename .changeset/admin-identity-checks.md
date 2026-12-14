---
'@mitumba/sdk': minor
---

Add `admin.listIdentityChecks()`, `admin.approveIdentityCheck()` and `admin.rejectIdentityCheck()` with the `AdminIdentityCheck`, `IdentityCheckListStatus`, `ApproveIdentityCheckInput` and `RejectIdentityCheckInput` types. `owner_legal_name` is added to `WholesaleApplication.business` (a new `business` field) and is required on `SaveWholesaleInput.business`. `documents.upload()` accepts an identity check id as `subjectId` for `identity_document`.
