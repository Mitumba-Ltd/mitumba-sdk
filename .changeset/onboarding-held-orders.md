---
'@mitumba/sdk': minor
---

New `onboarding.getHeldOrders(storeId, { limit?, cursor? })`: the orders behind a shop's pending payouts (`GET /listings/onboarding/stores/:id/held-orders`), newest first, paginated. Returns `{ store_id, kind, orders, next_cursor }`; each order has `order_id`, `kind`, `title`, `photo_url`, `buyer_first_name` (first name only), `delivered_at`, `amount_minor` and `currency` (new types `HeldOrder`, `HeldOrdersPage`, `HeldOrdersParams`). Needs an active member whose role grants `store:earnings.read`: `404` for anyone else who is not an active member, `403` without the permission. `onboarding.get` is unchanged.
