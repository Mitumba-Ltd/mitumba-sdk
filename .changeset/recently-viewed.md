---
'@mitumba/sdk': minor
---

Add `listings.recordView`, `listings.getRecentlyViewed` and `listings.clearRecentlyViewed`, with `RecentlyViewedItem`, `RecentlyViewedList` and `RecordViewResult`. Every answer carries `mode` (`server` or `device`): in `device` mode the server stores nothing and the app keeps the row on the device.
