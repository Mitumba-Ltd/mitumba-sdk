---
"@mitumba/sdk": minor
---

Bales on the category catalogue:
- New methods: `wholesale.baleCategories`, `baleCategoryAttributes`, `setBaleVariants`, `updateBaleVariants`, `uploadBaleOptionValueImage` and `removeBaleOptionValueImage`.
- `createBale` takes `NewBaleInput`: a category, attributes, options and variants. The earlier shape is kept as the deprecated `LegacyCreateBaleInput`.
- `updateBale` takes `UpdateBaleInput`.
- `Bale` and `BaleDetail` carry the category, contents, flaws, what's included, arrival, depot, availability, price per kg, options, variants and a details table.
- `wholesaleFeed` filters by attribute, weight and price, and sorts.
- Bale orders name a `variant_id` and return the frozen `variant`.
- The earlier `Bale` fields are deprecated. `grade` and `weight_kg` can now be null.
