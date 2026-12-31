---
'@mitumba/sdk': minor
---

Add `listings.removeImage(listingId, imageId)` and `listings.reorderImages(listingId, imageIds)` for the photos of a saved piece, with the `ListingImageOrder` type. `listings.getById` and `get` now return `ListingWithImages`, which adds optional `views_7d` and `saves_7d` for the seller and the shop's team.
