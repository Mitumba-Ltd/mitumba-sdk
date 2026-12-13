---
'@mitumba/sdk': minor
---

- `auth.sendPhoneCode(phone)` and `auth.confirmPhoneCode(phone, code)`: verify a phone number with an SMS code.
- `auth.sendStepUpSms()` and `auth.verifyStepUpSms(code)`: step up with an SMS code. The returned session is stored the way `login` stores it.
- `UserProfile.phone_verified_at` and `UserProfile.email_verified_at`; `AuthCapabilities.phone_signup_enabled`.
- New `onboarding` module: `get`, `saveDraft`, `discardDraft`, `checkSlug`, `openRetailShop` (sends the `idempotencyKey` option as the `Idempotency-Key` header), `saveWholesale` and `submitWholesale`. `openRetailShop` and `saveWholesale` refresh the session when the response has `refresh_required`.
- New `identity` module: `start`, `latest` (`null` when there is no check) and `submitManual`.
- `WholesaleStore.review_status` and `WholesaleStore.review_note`.
- New types: `OnboardingState`, `ChecklistItem`, `WholesaleApplication`, `IdentityCheck`, `OpenRetailShopInput`, `SaveWholesaleInput`, `StartIdentityCheckInput`.
