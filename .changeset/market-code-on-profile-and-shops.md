---
'@mitumba/sdk': minor
---

The market on the account and on shops. `UserProfile.market_code: string | null` is the market of the account's verified phone (null until a phone is verified). `Store.market_code` (so also on each row of `stores.getMyStores`, `StoreMembershipFields` rows being `Store & StoreMembershipFields`), `MyShop.market_code`, `MyWholesaleStore.market_code` and `WholesaleStore.market_code` carry the market a shop trades in, as a code from `markets.list`. Adopt it after the server that sends it is deployed; until then the field is absent at runtime.
