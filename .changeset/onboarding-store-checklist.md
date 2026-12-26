---
'@mitumba/sdk': minor
---

New `onboarding.getStoreChecklist(storeId)`: a member of a shop's team reads the shop's setup checklist (`GET /listings/onboarding/stores/:id/checklist`) and gets `{ store_id, kind, checklist }` (new type `StoreChecklist`). Statuses only. A step behind a permission the caller's role lacks is left out (`payout` needs `store:earnings.read`, `identity` needs `store:store.close`). `404` for anyone who is not an active member. `onboarding.get` is unchanged.
