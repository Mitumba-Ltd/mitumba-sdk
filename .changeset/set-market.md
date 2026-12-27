---
'@mitumba/sdk': minor
---

An account may have no market. `auth.setMarket(code)` (`PATCH /auth/me/market`) sets it while no verified phone has decided it, and rejects with `409 market_locked` afterwards or `422 market_unresolved` for a code the registry does not know. `UserProfile.market_code` is the stored market (null until set) and `UserProfile.market_locked` says a verified phone has decided it. `isMarketUnresolved(error)` and `isMarketLocked(error)` recognise the two errors, so an app can show its market chooser on `market_unresolved` and retry. `EmailRegisterInput.market` is optional on the server too: with none, sign-up succeeds and the account has no market.
