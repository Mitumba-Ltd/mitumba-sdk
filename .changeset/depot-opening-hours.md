---
'@mitumba/sdk': minor
---

A wholesale depot has opening hours. `AddDepotInput.opening_hours` and `wholesale.updateDepot(id, { region_id?, opening_hours? })` (the new `UpdateDepotInput`: a field left out stays as it is, `null` clears it) take a week of `DayHours` (`{ open, close }`, 24-hour `HH:MM`, a day left out is closed), and `WholesaleDepot` and `DepotRegion` return `opening_hours` (`WeeklyHours`, every day present, closed days `null`) and `opening_hours_text` (`Mon-Sat 7:00-19:00`), both `null` when the depot has not said. New types: `Weekday`, `DayHours`, `WeeklyHours`, `UpdateDepotInput`. `updateDepot`'s `region_id` is now optional. `ui-request: depot-opening-hours`
