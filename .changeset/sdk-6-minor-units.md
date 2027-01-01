---
'@mitumba/sdk': major
---

6.0.0: amounts are minor units with a currency, and the market-specific names are gone (Mitumba-Ltd/mitumba-sdk#550).

**Breaking.** The 24 `*_kes` fields (whole units of one currency) are removed and replaced by `*_minor` (integer minor units of the `currency` the same object carries). The server has sent both names until now.

`amount_due`, `amount`, `bpf`, `commission`, `commission_vat`, `est_value`, `failed`, `first_payout_cap`, `freight`, `freight_reimbursement`, `from`, `line`, `listing`, `on_hold`, `paid`, `per_bale`, `per_kg`, `price`, `receive`, `subtotal`, `total`, `unit` and `waiting`: rename `X_kes` to `X_minor`. The doc-comment typo `mount_due_kes` is removed. Objects that carry these amounts now type `currency` (`string`, or `string | null` where the server cannot tell yet: a row not yet filled, a cart spanning currencies). To show an amount, divide by `10 ** minor_unit` of that currency (from `markets.list`) or use `formatMoney`.

Inputs: send a price as `price_minor` (and `unit_minor` for a quote) with `currency`; the currency must be the shop's own and the amount a whole number of units.

Also breaking: `PayoutMethodType` and `IdentityDocumentType` are `string` (the server checks them against the market's own list, which `markets.list` returns), and `CheckoutStatusResponse.amount.currency` is `string` (was the literal `'KES'`).

Added (not breaking): `checkouts.quoteCrossBorder`, `checkouts.createCrossBorder`, `pay.payCrossBorderCheckout`, `GetCheckoutResponse.cross_border`, and their types, for a buyer pricing and paying pieces from another market.

Migration: rename `*_kes` to `*_minor` for the fields above, read `currency` from the same object, and replace any `KES` literal with it.
