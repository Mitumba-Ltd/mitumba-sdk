---
'@mitumba/sdk': minor
---

Add `stores.getOverview(kind, storeId)`: the Overview of a shop in one read (sales and views of this week and this month against the same stretch before, the last seven days as a series, `is_team_member`, `can_see_money` and `team_count`), with the `ShopOverview` and `OverviewFigure` types. A figure the role may not read is null instead of a 403.
