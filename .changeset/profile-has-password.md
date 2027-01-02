---
'@mitumba/sdk': minor
---

`UserProfile.has_password?: boolean`: false for an account made with a passkey or a phone number only, so a screen can offer "Add a password" (through the reset link, `auth.forgotPassword`) instead of "Change password". `settings.changePassword()` on such an account fails with `409 password_required`.
