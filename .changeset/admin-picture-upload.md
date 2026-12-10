---
'@mitumba/sdk': minor
---

Add admin picture upload methods.

- `admin.uploadCategoryPicture(categoryId, file)` (`POST /admin/categories/:id/picture`) and `admin.uploadCollectionPicture(id, file)` (`POST /admin/collections/:id/picture`). Each takes a `Blob` sent as multipart/form-data field `file` (WebP, JPEG or PNG, at most 2 MB), needs `categories:manage` and returns the updated `AdminCategory` / `AdminCollection` with its new `image_url`.
- Errors: `400` `file_required`, `empty_file`, `invalid_image`, `image_too_large`; `404` `not_found`; `503` `storage_unavailable`.
