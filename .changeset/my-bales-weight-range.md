---
'@mitumba/sdk': minor
---

Each `MyBale` from `wholesale.myBales()` has `weight_kg_min` and `weight_kg_max`: the lightest and heaviest variant on sale, in kg (`null` when none is on sale). Read them instead of the deprecated `Bale.weight_kg`, and `grade_value_id` instead of `Bale.grade`; the deprecated fields stay through 5.x.
