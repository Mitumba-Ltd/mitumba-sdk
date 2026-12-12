---
'@mitumba/sdk': minor
---

- `BaleOrder` gains `delivery: BaleOrderDelivery | null` (`{ quote_id, carrier, tier: 'counter' | 'api', method, band, per_bale_kes, freight_kes, hub, address }`) and `parcel: BaleOrderParcel | null` (`{ id, status, carrier, carrier_name, waybill_number, tracking_number, tracking_url, tracking_website }`). Store views also carry `parcel_step?: BaleParcelStep | null` (`'handover' | 'ready' | 'wait'`) and `freight_reimbursement_kes?: number`. `freight_kes` and `amount_due_kes` were already typed.
- `CreateBaleOrderInput` gains `delivery_quote_id?` and `address_id?` (both required for `fulfillment: 'courier'`, not allowed for `'pickup'`). `CreatedBaleOrder` gains `freight_kes: number | null`. Errors of `wholesale.createBaleOrder`: `400 delivery_required | delivery_not_allowed`, `404 address_not_found`, `422 bale_quote_invalid`, `409 bale_quote_expired | bale_quote_claimed | delivery_unavailable`, `503 delivery_unavailable`.
- New types `BaleOrderDelivery`, `BaleOrderParcel`, `BaleOrderParcelStatus`, `BaleParcelStep`.
