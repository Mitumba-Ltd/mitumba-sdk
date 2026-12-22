---
'@mitumba/sdk': minor
---

`Market` (from `markets.list()`) has an optional `business_tax_id` field: `{ label: string; example: string; pattern: string }`, the market's name for a business's tax identifier (for example "KRA PIN"), a valid example, and a regular expression source it matches after trimming and upper-casing. The new `MarketBusinessTaxId` type is exported. Existing fields are unchanged.
