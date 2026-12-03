---
'@mitumba/sdk': minor
---

Operators read a shop's team and audit log.

- `admin.getShopTeam(storeId, { page? })` calls `GET /admin/stores/:storeId/team` (`admin:read`) and returns `AdminShopTeam`: the shop's active members and one page of its audit log, 50 entries newest first, with each entry's recorded `detail`. Closed shops are included. `404 not_found` for no such shop.
- New exports: `AdminShopTeam`, `AdminShopMember`, `AdminShopAuditEntry`.
