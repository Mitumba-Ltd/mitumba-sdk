---
'@mitumba/sdk': minor
---

Auth: an invite link and who joined through it (attribution only, no reward). `auth.getInviteLink()` gives the account's code and link, `auth.listInvites({ cursor, limit })` lists the people who joined through it with how many joined and how many placed a first order (`InviteList`, `Invite`, `InviteStatus`, `InviteLink`), and `auth.claimInvite(code)` lets a new account say which link it came through (once, within 14 days of joining; `InviteClaim`).
