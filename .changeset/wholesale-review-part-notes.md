---
'@mitumba/sdk': minor
---

A reviewer's note for each part of a wholesale application. `WholesaleApplication.review_part_notes` (optional, nullable) holds `{ note, saved_again }` for each of `business`, `store`, `depot`, `proof` and `agreement` the reviewer flagged; `saved_again` turns true when the seller saves that part again. New `admin.rejectWholesaleApplication(storeId, { reason?, part_notes? })` asks for changes with an overall reason, a note per part, or both (`rejectWholesaleStore` keeps working). New types `WholesaleReviewPart`, `WholesalePartNote` and `RejectWholesaleApplicationInput`.
