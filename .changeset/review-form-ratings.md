---
'@mitumba/sdk': minor
---

Reviews: the review form's ratings and answers. `reviews.create` and `reviews.updateReview` accept `piece_rating`, `shop_rating`, `matched_photos` (`yes`, `mostly`, `no`) and `on_time` (`yes`, `late`); `rating` becomes optional on create (send it, or `shop_rating`, equal when both). `Review` and `OwnReview` carry the four fields (`ReviewFormAnswers`, `ReviewMatchedPhotos`, `ReviewOnTime`), and `StoreReviewsPage` gains `avg_piece_rating` and `piece_rating_count`. A review with one `rating` stays valid: its `shop_rating` reads as the `rating` and the other fields are `null`.
