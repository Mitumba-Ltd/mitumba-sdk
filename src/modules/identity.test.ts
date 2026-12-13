import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { IdentityModule } from './identity'
import { MemoryTokenStore } from '../token-store'
import type { IdentityCheck, StartIdentityCheckInput } from '../types'

const check: IdentityCheck = {
  id: 'idc_1',
  tier: 1,
  status: 'pending',
  result_code: null,
  registered_name: null,
  id_number_last3: '678',
  document_type: 'national_id',
  attempts_left: 2,
  created_at: '2026-01-01T00:00:00Z',
  decided_at: null,
}

const tier1: StartIdentityCheckInput = {
  tier: 1,
  document_type: 'national_id',
  id_number: '12345678',
  full_name: 'Wanjiru Kamau',
  date_of_birth: '1990-04-02',
  consent_version: '2026-12',
}

describe('IdentityModule', () => {
  let apiClient: APIClient
  let identity: IdentityModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore(), token: 'tok' })
    identity = new IdentityModule(apiClient)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('start', () => {
    it('calls POST /listings/identity/checks', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue(check)
      const result = await identity.start(tier1)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/identity/checks', tier1, undefined)
      expect(result).toEqual(check)
    })

    it('returns the capture details of a tier 2 check', async () => {
      const capture = { provider: 'smile_id', token: 't', partner_id: 'p', job_id: 'j' }
      vi.spyOn(apiClient, 'post').mockResolvedValue({ ...check, tier: 2, capture })
      const result = await identity.start({ ...tier1, tier: 2, biometric_consent_version: '2026-12' })
      expect(result.capture).toEqual(capture)
    })

    it.each([
      [409, 'identity_in_use'],
      [409, 'attempts_exhausted'],
      [400, 'invalid_input'],
    ])('rejects with %i %s', async (status, code) => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(status, { error: code, message: code }))
      await expect(identity.start(tier1)).rejects.toMatchObject({ status, code })
    })
  })

  describe('latest', () => {
    it('calls GET /listings/identity/checks/latest', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue(check)
      const result = await identity.latest()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/identity/checks/latest', undefined, undefined)
      expect(result).toEqual(check)
    })

    it('returns null when the answer is 204', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
      await expect(identity.latest()).resolves.toBeNull()
      expect(fetch).toHaveBeenCalledTimes(1)
    })

    it('rejects with 401', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(new APIError(401, { error: 'unauthorized', message: 'Sign in.' }))
      await expect(identity.latest()).rejects.toMatchObject({ status: 401 })
    })
  })

  describe('submitManual', () => {
    it('calls POST /listings/identity/checks/:id/manual with the document id', async () => {
      const inReview = { ...check, status: 'review' as const }
      vi.spyOn(apiClient, 'post').mockResolvedValue(inReview)
      const result = await identity.submitManual('idc_1', 'doc_9')
      expect(apiClient.post).toHaveBeenCalledWith('/listings/identity/checks/idc_1/manual', { document_id: 'doc_9' }, undefined)
      expect(result.status).toBe('review')
    })

    it('rejects with 404', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(404, { error: 'not_found', message: 'No such check.' }))
      await expect(identity.submitManual('nope', 'doc_9')).rejects.toMatchObject({ status: 404 })
    })
  })
})
