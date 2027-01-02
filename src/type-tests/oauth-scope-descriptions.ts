import type { OAuthConsent, OAuthConsentRequired, OAuthScopeDescription } from '../index'

const description: OAuthScopeDescription = { scope: 'listings:write', access: 'write', en: 'Change listings', sw: 'Kubadilisha bidhaa' }
// @ts-expect-error access is 'read' or 'write' only
const bad: OAuthScopeDescription = { ...description, access: 'admin' }

const required: OAuthConsentRequired = {
  consent_required: true, client_id: 'c', client_name: 'C', scopes: ['listings:write'], scope_descriptions: [description],
}
const consent: OAuthConsent = {
  client_id: 'c', client_name: 'C', scopes: ['listings:write'], scope_descriptions: [description], granted_at: '2027-01-01T00:00:00.000Z',
}
// @ts-expect-error scope_descriptions is part of the answer
const missing: OAuthConsent = { client_id: 'c', client_name: 'C', scopes: [], granted_at: '' }

export { bad, required, consent, missing }
