---
'@mitumba/sdk': minor
---

`PayoutMethodType` and `AddPayoutDestinationInput` take `airtel_mobile`: Airtel Money, given as a phone number like M-Pesa. A market lists it among its methods only once it offers it, so a client that renders the list never meets it before then. A client that keeps a table keyed by `PayoutMethodType` needs an entry for it.
