---
'@mitumba/sdk': minor
---

Markets: `markets.listingPricing(code)` reads `GET /markets/:code/listing-pricing`, a market's lowest live listing price and bulk reprice steps in whole units of its currency (new `MarketListingPricingResponse`), so a price field can state the floor of the seller's market.
