---
'@mitumba/sdk': minor
---

Listing drafts, package size and the shop inventory.

- `listings.create` takes `status: 'draft'` (a title of 1+ characters, price optional), `stock_quantity` and `package_size`. `CreateListingInput` is now `PublishedListingInput | DraftListingInput`.
- `listings.update` takes `stock_quantity` and `package_size`. `UpdateListingInput` is its own interface and no longer includes `store_id`.
- `listings.updateStatus(id, 'active')` publishes a draft; a draft that is not ready answers 422 `not_ready`. `notReadyToPublish(error)` tells it apart.
- `Listing` gains optional `stock_quantity`, `package_size` and `package_source`.
- `stores.getInventory(storeId, { status?, q?, page? })` returns `InventoryPage`: the team's stock in every status, with counts per status.
- New exports: `PACKAGE_SIZES`, `PackageSize`, `PackageSource`, `InventoryItem`, `InventoryParams`, `InventoryPage`, `PublishedListingInput`, `DraftListingInput`.
