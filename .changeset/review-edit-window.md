---
'@mitumba/sdk': minor
---

Reviews: `reviews.updateReview(storeId, reviewId, { rating?, comment?, photos? })` and `reviews.deleteReview(storeId, reviewId)` change or remove the caller's own review within 24 hours of sending it (409 `review_locked` after), and `reviews.getMyOrderReview(orderId)` reads the caller's review of an order with `review_until` and `reviewable` (types `UpdateReviewInput`, `OwnReview`, `OrderReviewState`). `Review.editable_until`, `ReviewableOrder.review_until` (orders are reviewable for 30 days after delivery; `create` refuses with 409 `review_window_closed` after) and `editable_until` on the `create` answer. Checkouts: `CheckoutShopOrder.order_number` and `store_name`.
