---
'@mitumba/sdk': minor
---

`reviews.list(storeId, params)` takes filters (`rating`, `with_photos`, `topic: 'fit' | 'delivery'`) as well as a page number, and its answer carries `filter_counts` and `filtered_total`. Each `Review` carries `photos` and `topics`. `CreateReviewInput` takes `photos` (up to 5 URLs from `POST /listings/uploads`); a photo that is not the buyer's upload is `400 invalid_photo`.
