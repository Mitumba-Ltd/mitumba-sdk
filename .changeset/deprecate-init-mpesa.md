---
'@mitumba/sdk': minor
---

Deprecate `pay.initMpesa`, `pay.initiateStk` and `pay.initPaystack` in favour of a Mitumba Pay session for the order (`MitumbaPay.createCheckoutSession` with `source: { type: 'order', id }`, then `openMitumbaPay`). The methods keep their routes, inputs and responses.
