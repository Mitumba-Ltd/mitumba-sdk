---
'@mitumba/sdk': minor
---

`Market.agreement_versions` (new type `MarketAgreementVersions`): the current version of each agreement a person accepts in the market (`seller_terms`, `wholesale_terms`, `privacy`, `biometric_consent`), returned by `GET /markets`. Send them back as the agreement versions when opening a shop, applying as a wholesaler or starting an identity check. Optional in the type so a build against an older backend still types.
