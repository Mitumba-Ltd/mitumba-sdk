---
'@mitumba/sdk': minor
---

Your data. `settings.getVisibility()` and `settings.updateVisibility(profile)` choose who sees the name on the account's public reviews (`everyone`, `first_name`, `nobody`; `ProfileVisibility`); `settings.clearHistory(scope)` deletes recently viewed pieces, recent searches or both (`ClearHistoryScope`, `ClearHistoryResult`); `settings.requestDataExport()`, `settings.getDataExportStatus()` and `settings.downloadDataExport(id)` ask for, follow and read a copy of the account's data (`DataExportStatus`, `DataExportRequested`, `DataExportFile`). `auth.requestAccountDeletion` takes an optional `{ reason, note }` (`DeletionReason`, `RequestAccountDeletionInput`); called with options alone it works as before.
