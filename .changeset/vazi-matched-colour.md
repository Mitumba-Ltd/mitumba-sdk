---
'@mitumba/sdk': minor
---

Add the matched colour to VAZI outfit items.

- `VAZIOutfitItem` (`GET /vazi/feed`, `GET /vazi/complete/:listing_id`) and `VAZIOutfitDetailItem` (`GET /vazi/outfits/:id`) gain optional `matched_colour: string | null` and `matched_colour_name: string | null`.
- `matched_colour` is the palette colour the piece matched the outfit on, as a lower-case hex (`#rrggbb`), or `null`.
- `matched_colour_name` is the listing's label for that colour when it has a photo in it; the item's `imageUrl` / `image_url` is then that photo. Otherwise it is `null` and the image is the cover photo.
- Both fields are absent from responses that predate them.
