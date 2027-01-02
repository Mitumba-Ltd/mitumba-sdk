---
'@mitumba/sdk': minor
---

Categories menu sections. `listings.getCategoryMenu()` (`GET /listings/categories/menu`) returns `CategoryMenu`: ordered `sections` (Clothing, Shoes and bags, For the home, Buy in bulk) whose items are existing category nodes or the `bales` and `wholesale_shops` links, and up to two `featured` subcategories. Types `CategoryMenuSection`, `CategoryMenuItem`, `CategoryMenuFeatured`; constants `CATEGORY_MENU_SECTION_IDS` and `CATEGORY_MENU_SECTION_LABELS` (English and Kiswahili). Closes #622.
