---
'@mitumba/sdk': minor
---

`auth.register` with an email takes the market the sign-up page resolved: `EmailRegisterInput.market` (a market code such as `"KE"`, one of the codes `GET /markets` returns). The server never picks a market for an account: a missing or unknown code is refused with `422 market_unresolved` (`EmailRegisterMarketRefusal`) and no account is created. The field is optional in the type so existing callers still compile, but a server that has the change refuses a register without it. A verified phone number later replaces the sign-up market with the number's own.
