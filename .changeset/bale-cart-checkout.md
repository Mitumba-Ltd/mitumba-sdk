---
'@mitumba/sdk': minor
---

- `wholesale.baleCart`, `addToBaleCart`, `changeBaleCartQuantity` and `removeFromBaleCart` for `/listings/bale-cart`, and `wholesale.createBaleCheckout`, `baleCheckout` and `cancelBaleCheckout` for `/listings/bale-checkouts`.
- A checkout of bale orders is paid with one payment session whose source is `{ type: 'checkout', id }`.
- `BaleOrder.checkout_id`: the checkout an order was placed in, or null.
- Types: `BaleCart`, `BaleCartGroup`, `BaleCartLine`, `BaleCartProblem`, `AddToBaleCartInput`, `AddedBaleCartLine`, `CreateBaleCheckoutInput`, `BaleCheckoutLineInput`, `CreatedBaleCheckout`, `BaleCheckout`, `BaleCheckoutOrder`, `BaleCheckoutStatus`, `BaleCheckoutMoney`.
