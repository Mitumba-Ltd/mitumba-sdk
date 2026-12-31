---
'@mitumba/sdk': minor
---

Notification settings: `NotificationPreferences.channelEnabled` is a master switch per outside channel (`email`, `push`, `whatsapp`, `telegram`, `sms`) that stops that channel for every event the caller may turn off without changing the category cells; `updatePreferenceSettings` takes `channelEnabled` (only the channels named change). `QuietHours` gains `days` (`QuietDay[]`, named by the day the window starts on; `['sat', 'sun']` is weekends). `Address` carries `market_code`, so an address book can group by market.
