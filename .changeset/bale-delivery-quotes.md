---
'@mitumba/sdk': minor
---

- WholesaleDepot.region_id: string | null and `AddDepotInput.region_id?: string | null`: the county a depot dispatches from, a region id from `markets.regions('KE')`. New `wholesale.updateDepot(id, { region_id })` (`PATCH /listings/wholesale/store/depots/:id`; `null` clears it). `addDepot` and `updateDepot` answer `{ id, region_id }` (type `DepotRegion`). Errors: `400 invalid_region`, `400 invalid_input`, `404 depot_not_found`.
- `wholesale.quoteBaleDelivery(input)` (`POST /logistics/bale-quotes`, authenticated): prices delivery of `qty` bales (1 to 20) of a variant to `address_id` or `destination`. Answers `{ options, band, pieces, weight_kg }` with `BaleDeliveryOption` entries `{ quote_id, carrier, carrier_name, method, per_bale, total, eta_days?, expires_at, hub? }`, money as `{ currency, minor_units }`; or `{ options: [], reason: 'not_served' | 'too_heavy', pieces, weight_kg }`. Errors: `400 invalid_input`, `404 bale_not_found | variant_not_found | address_not_found`, `409 origin_not_set | bale_weight_invalid`. New types `BaleDeliveryQuoteInput`, `BaleDeliveryQuotes`, `BaleDeliveryOption`, `BaleDeliveryDestination`, `BaleFreightBand`.
