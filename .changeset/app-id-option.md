---
'@mitumba/sdk': minor
---

`appId` client option: `new MitumbaClient({ baseUrl, appId: 'seller' })`. `auth.login()` and `auth.verify2FA()` send it as the `X-Mitumba-App` header so a session shows which app it belongs to. Lowercase letters, digits, `-` and `_`, 1 to 40 characters; an invalid value is ignored. A label only: it grants nothing. `RequestOptions.headers` cannot override it.
