---
'@mitumba/sdk': minor
---

`OAuthScopeDescription` (`scope`, `access: 'read' | 'write'`, `en`, `sw`). `OAuthConsentRequired.scope_descriptions` and `OAuthConsent.scope_descriptions` list the resource scopes of a consent in English and Kiswahili with a read or write marker (identity scopes are not described). `OidcDiscovery.scopes_supported` now also lists the resource scopes (`account:read`, `listings:read`, `listings:write`, `orders:read`, `shop:manage`).
