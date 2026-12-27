---
'@mitumba/sdk': minor
---

One list for retail and wholesale shops. New `stores.getMyShops()` (`GET /listings/shops/mine`) answers `{ data: MyShop[] }`: retail shops first, then wholesale stores, each with `kind`, `my_role`, `my_permissions`, `is_owner`, `figures` and `review_status` (null for retail). `StoreMembershipFields` gains `kind: 'retail'` and `MyWholesaleStore` gains `kind: 'wholesale'`. New types `ShopKind` and `MyShop`. Adopt it after the server that sends `kind` is deployed.
