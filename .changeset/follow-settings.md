---
'@mitumba/sdk': minor
---

Per-shop follow settings: `stores.getFollowSettings(storeId)` and `stores.updateFollowSettings(storeId, { new_pieces?, price_drops?, shop_news? })` with the `FollowSettings` type. `stores.getFollowing` rows carry `new_count` and `follow_settings`, and take `peek` to read the counts without resetting them; `getBySlug` carries `follow_settings` for a follower.
