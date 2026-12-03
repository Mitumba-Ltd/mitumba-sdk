---
'@mitumba/sdk': minor
---

Shop replies to reviews.

- `reviews.reply(storeId, reviewId, body)` writes the shop's one public reply to a review, or edits it within 24 hours of first writing it (`409 reply_locked` after). It returns `ReviewReply`.
- `Review` gains optional `reply: ReviewReply | null`, which is shown as the shop's name.
- `admin.removeReviewReply(reviewId, reason)` and `admin.reinstateReviewReply(reviewId)` moderate replies.
- New export: `ReviewReply`.
