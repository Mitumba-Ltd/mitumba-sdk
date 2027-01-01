import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { OnboardingModule } from './onboarding'
import { MemoryTokenStore } from '../token-store'
import type { OnboardingState, OpenRetailShopInput, SaveWholesaleInput, WholesaleApplication } from '../types'

const retailInput: OpenRetailShopInput = {
  legal_name: 'Wanjiru Kamau',
  phone: '+254712345678',
  county: 'Nairobi',
  shop: { name: 'Mama Wanjiku', slug: 'mama-wanjiku', category: 'womens-clothing', tagline: null, logo_url: null, banner_url: null },
  agreements: { seller_terms: '2026-12' },
}

const application: WholesaleApplication = {
  store_id: 'ws_1',
  review_status: 'draft',
  review_note: null,
  review_part_notes: { proof: { note: 'Photos are blurred.', saved_again: false } },
  submitted_at: null,
  business: null,
  store: null,
  depots: [],
  proof_document_ids: [],
  sections: {
    business: { done: false, missing: ['kra_pin'] },
    identity: { done: false, missing: [] },
    store: { done: false, missing: [] },
    depot: { done: false, missing: [] },
    proof: { done: false, missing: [] },
    agreement: { done: false, missing: [] },
  },
}

const savedApplication: WholesaleApplication = {
  ...application,
  store: { name: 'Gikomba Bale Traders', tagline: null, description: 'Sorted grade A bales.', origins: ['UK', 'Canada'], logo_url: null },
  depots: [{ id: 'dp_1', name: 'Gikomba main depot', region_id: 'nairobi', area: 'Gikomba', address: 'Stall 214' }],
  proof_document_ids: ['doc_1', 'doc_2'],
}

const newSession = { access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 900 }

describe('OnboardingModule', () => {
  let apiClient: APIClient
  let onboarding: OnboardingModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    onboarding = new OnboardingModule(apiClient)
  })

  /** Route the mocked client: the refresh call answers with a session, any other with `response`. */
  function mockPost(response: unknown): void {
    vi.spyOn(apiClient, 'post').mockImplementation(async (path: string) => (path === '/auth/refresh' ? newSession : response) as never)
    vi.spyOn(apiClient, 'setSession').mockResolvedValue(undefined)
  }

  describe('getStoreChecklist', () => {
    it('calls GET /listings/onboarding/stores/:id/checklist with the id encoded', async () => {
      const body = { store_id: 's/1', kind: 'retail', checklist: [{ id: 'phone', status: 'done', required: true }] }
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)
      await expect(onboarding.getStoreChecklist('s/1')).resolves.toEqual(body)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/onboarding/stores/s%2F1/checklist', undefined, undefined)
    })

    it('rejects with 404 for someone who is not on the team', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue({ status: 404, code: 'not_found' })
      await expect(onboarding.getStoreChecklist('s1')).rejects.toMatchObject({ status: 404 })
    })
  })

  describe('getHeldOrders', () => {
    it('calls GET /listings/onboarding/stores/:id/held-orders with the id encoded and the page parameters', async () => {
      const body = { store_id: 's/1', kind: 'retail', orders: [], next_cursor: null }
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)
      await expect(onboarding.getHeldOrders('s/1', { limit: 10, cursor: 'abc' })).resolves.toEqual(body)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/onboarding/stores/s%2F1/held-orders', { limit: 10, cursor: 'abc' }, undefined)
    })

    it('sends no parameters by default and rejects with 403 without the earnings permission', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue({ status: 403, code: 'store_forbidden' })
      await expect(onboarding.getHeldOrders('s1')).rejects.toMatchObject({ status: 403 })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/onboarding/stores/s1/held-orders', undefined, undefined)
    })
  })

  describe('get', () => {
    it('calls GET /listings/onboarding', async () => {
      const state = { kind: 'none', draft: null, checklist: [], identity: { tier: 0, required_tier: 0, latest: null, name_check: { status: 'none', source: null, first_payout_cap_minor: null, manual_review_needed: false } }, payout_waiting: null }
      vi.spyOn(apiClient, 'get').mockResolvedValue(state)
      const result = await onboarding.get()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/onboarding', undefined, undefined)
      expect(result).toEqual(state)
    })

    it('returns the account and the shop the caller owns', async () => {
      const state: OnboardingState = {
        kind: 'retail', draft: null, checklist: [], identity: { tier: 0, required_tier: 0, latest: null, name_check: { status: 'none', source: null, first_payout_cap_minor: null, manual_review_needed: false } }, payout_waiting: null,
        account: { display_name: 'Achieng Otieno', county: 'Kisumu', legal_name: 'Achieng A. Otieno' },
        shop: { kind: 'retail', name: 'Achieng Thrift', listing_count: 18 },
      }
      vi.spyOn(apiClient, 'get').mockResolvedValue(state)
      const result = await onboarding.get()
      expect(result.account?.county).toBe('Kisumu')
      const legal: string | null | undefined = result.account?.legal_name
      expect(legal).toBe('Achieng A. Otieno')
      expect(result.shop).toEqual({ kind: 'retail', name: 'Achieng Thrift', listing_count: 18 })
      // Compile-time: the nullability and literal types of the new fields.
      const county: string | null | undefined = result.account?.county
      const kind: 'retail' | 'wholesale' | undefined = result.shop?.kind
      const none: OnboardingState = { ...state, account: { display_name: null, county: null }, shop: null }
      expect([county, kind, none.shop]).toEqual(['Kisumu', 'retail', null])
    })

    it('returns where payouts go, masked, or null', async () => {
      const base = { kind: 'retail', draft: null, checklist: [], identity: { tier: 0, required_tier: 0, latest: null, name_check: { status: 'none', source: null, first_payout_cap_minor: null, manual_review_needed: false } }, payout_waiting: null } as const
      const destination = { method: 'mpesa_mobile', method_name: 'M-Pesa', label: 'M-Pesa 0712 \u2022\u2022\u2022 345', state: 'cooling_off' } as const
      vi.spyOn(apiClient, 'get').mockResolvedValue({ ...base, payout_destination: destination })
      const result = await onboarding.get()
      const shown: string | undefined = result.payout_destination?.label
      expect(shown).toBe('M-Pesa 0712 \u2022\u2022\u2022 345')
      expect(result.payout_destination?.state).toBe('cooling_off')
      vi.spyOn(apiClient, 'get').mockResolvedValue({ ...base, payout_destination: null })
      expect((await onboarding.get()).payout_destination).toBeNull()
    })

    it('rejects with 401', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(new APIError(401, { error: 'unauthorized', message: 'Sign in.' }))
      await expect(onboarding.get()).rejects.toMatchObject({ status: 401 })
    })
  })

  describe('saveDraft', () => {
    it('calls PUT /listings/onboarding/draft', async () => {
      vi.spyOn(apiClient, 'put').mockResolvedValue({ updated_at: '2026-01-01T00:00:00Z' })
      const result = await onboarding.saveDraft('retail', 'shop', { name: 'Mama' })
      expect(apiClient.put).toHaveBeenCalledWith('/listings/onboarding/draft', { kind: 'retail', step: 'shop', data: { name: 'Mama' } }, undefined)
      expect(result).toEqual({ updated_at: '2026-01-01T00:00:00Z' })
    })

    it('rejects with invalid_input', async () => {
      vi.spyOn(apiClient, 'put').mockRejectedValue(new APIError(400, { error: 'invalid_input', message: 'Bad data.' }))
      await expect(onboarding.saveDraft('wholesale', 'business', {})).rejects.toMatchObject({ status: 400, code: 'invalid_input' })
    })
  })

  describe('discardDraft', () => {
    it('calls DELETE /listings/onboarding/draft with the kind and resolves with nothing on 204', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue(undefined)
      await expect(onboarding.discardDraft('wholesale')).resolves.toBeUndefined()
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/onboarding/draft?kind=wholesale', undefined, undefined)
    })

    it('rejects with 403', async () => {
      vi.spyOn(apiClient, 'delete').mockRejectedValue(new APIError(403, { error: 'forbidden', message: 'No.' }))
      await expect(onboarding.discardDraft('retail')).rejects.toMatchObject({ status: 403 })
    })
  })

  describe('checkSlug', () => {
    it('calls GET /listings/onboarding/slug with the name', async () => {
      const check = { slug: 'mama-wanjiku', available: false, suggestions: ['mama-wanjiku-2', 'mama-wanjiku-ke'] }
      vi.spyOn(apiClient, 'get').mockResolvedValue(check)
      const result = await onboarding.checkSlug('Mama Wanjiku')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/onboarding/slug', { name: 'Mama Wanjiku' }, undefined)
      expect(result).toEqual(check)
    })

    it('rejects with 400', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(new APIError(400, { error: 'invalid_input', message: 'Name needed.' }))
      await expect(onboarding.checkSlug('')).rejects.toMatchObject({ status: 400 })
    })
  })

  describe('checkPayoutName', () => {
    it('calls POST /listings/onboarding/payout-name-check with no body', async () => {
      const answer = { status: 'matched', identity_tier: 1 }
      vi.spyOn(apiClient, 'post').mockResolvedValue(answer)
      const result = await onboarding.checkPayoutName()
      expect(apiClient.post).toHaveBeenCalledWith('/listings/onboarding/payout-name-check', undefined, undefined)
      expect(result).toEqual(answer)
    })

    it('returns waiting_first_payout without a tier change', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 'waiting_first_payout', identity_tier: 0 })
      await expect(onboarding.checkPayoutName()).resolves.toEqual({ status: 'waiting_first_payout', identity_tier: 0 })
    })

    it('rejects with 401', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(401, { error: 'unauthorized', message: 'Sign in.' }))
      await expect(onboarding.checkPayoutName()).rejects.toMatchObject({ status: 401 })
    })
  })
  describe('openRetailShop', () => {
    it('sends the Idempotency-Key header and refreshes the session on refresh_required', async () => {
      const created = { store: { id: 's_1', slug: 'mama-wanjiku' }, roles: ['buyer', 'seller'], refresh_required: true }
      mockPost(created)
      vi.spyOn(apiClient, 'getStoredRefreshToken').mockResolvedValue('old-refresh')

      const result = await onboarding.openRetailShop(retailInput, { idempotencyKey: 'key-1' })

      expect(apiClient.post).toHaveBeenNthCalledWith(1, '/listings/onboarding/retail', retailInput, { headers: { 'Idempotency-Key': 'key-1' } })
      expect(apiClient.post).toHaveBeenNthCalledWith(2, '/auth/refresh', { refresh_token: 'old-refresh' }, { headers: undefined })
      expect(apiClient.setSession).toHaveBeenCalledWith(newSession)
      expect(result).toEqual(created)
    })

    it('does not refresh when refresh_required is false', async () => {
      mockPost({ store: { id: 's_1', slug: 'mama-wanjiku' }, roles: ['buyer', 'seller'], refresh_required: false })
      vi.spyOn(apiClient, 'getStoredRefreshToken').mockResolvedValue('old-refresh')
      await onboarding.openRetailShop(retailInput, { idempotencyKey: 'key-1' })
      expect(apiClient.post).toHaveBeenCalledTimes(1)
      expect(apiClient.setSession).not.toHaveBeenCalled()
    })

    it('skips the refresh when no refresh token is stored', async () => {
      mockPost({ store: { id: 's_1', slug: 'mama-wanjiku' }, roles: ['buyer', 'seller'], refresh_required: true })
      vi.spyOn(apiClient, 'getStoredRefreshToken').mockResolvedValue(null)
      await onboarding.openRetailShop(retailInput, { idempotencyKey: 'key-1' })
      expect(apiClient.post).toHaveBeenCalledTimes(1)
    })

    it('keeps caller headers next to the Idempotency-Key', async () => {
      mockPost({ store: { id: 's_1', slug: 'x' }, roles: [], refresh_required: false })
      await onboarding.openRetailShop(retailInput, { idempotencyKey: 'key-2', headers: { 'X-Test': '1' } })
      expect(apiClient.post).toHaveBeenCalledWith(
        '/listings/onboarding/retail',
        retailInput,
        { headers: { 'X-Test': '1', 'Idempotency-Key': 'key-2' } },
      )
    })

    it.each([
      [409, 'phone_unverified'],
      [409, 'slug_taken'],
      [409, 'is_wholesaler'],
      [409, 'already_seller'],
      [400, 'invalid_input'],
    ])('rejects with %i %s and does not refresh', async (status, code) => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(status, { error: code, message: code }))
      vi.spyOn(apiClient, 'setSession').mockResolvedValue(undefined)
      await expect(onboarding.openRetailShop(retailInput, { idempotencyKey: 'key-1' })).rejects.toMatchObject({ status, code })
      expect(apiClient.post).toHaveBeenCalledTimes(1)
      expect(apiClient.setSession).not.toHaveBeenCalled()
    })
  })

  describe('saveWholesale', () => {
    const input: SaveWholesaleInput = { business: { type: 'individual', name: 'Bales Ltd', kra_pin: 'A123456789Z', owner_legal_name: 'Wanjiru Kamau' } }

    it('calls POST /listings/onboarding/wholesale and refreshes the session on the creating call', async () => {
      mockPost({ ...application, refresh_required: true })
      vi.spyOn(apiClient, 'getStoredRefreshToken').mockResolvedValue('old-refresh')

      const result = await onboarding.saveWholesale(input)

      expect(apiClient.post).toHaveBeenNthCalledWith(1, '/listings/onboarding/wholesale', input, undefined)
      expect(apiClient.post).toHaveBeenNthCalledWith(2, '/auth/refresh', { refresh_token: 'old-refresh' }, undefined)
      expect(apiClient.setSession).toHaveBeenCalledWith(newSession)
      expect(result.refresh_required).toBe(true)
    })

    it('does not refresh on a later update', async () => {
      mockPost(application)
      vi.spyOn(apiClient, 'getStoredRefreshToken').mockResolvedValue('old-refresh')
      const result = await onboarding.saveWholesale(input)
      expect(apiClient.post).toHaveBeenCalledTimes(1)
      expect(result).toEqual(application)
    })

    it('returns the saved store, depots and proof photos so a part can be reopened', async () => {
      mockPost(savedApplication)
      vi.spyOn(apiClient, 'getStoredRefreshToken').mockResolvedValue('old-refresh')
      const result = await onboarding.saveWholesale(input)
      expect(result.store?.origins).toEqual(['UK', 'Canada'])
      expect(result.depots).toEqual([{ id: 'dp_1', name: 'Gikomba main depot', region_id: 'nairobi', area: 'Gikomba', address: 'Stall 214' }])
      expect(result.proof_document_ids).toEqual(['doc_1', 'doc_2'])
    })

    it.each([
      [409, 'is_retail_seller'],
      [400, 'invalid_input'],
    ])('rejects with %i %s', async (status, code) => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(status, { error: code, message: code }))
      await expect(onboarding.saveWholesale(input)).rejects.toMatchObject({ status, code })
    })
  })

  describe('submitWholesale', () => {
    it('calls POST /listings/onboarding/wholesale/submit', async () => {
      const pending = { ...application, review_status: 'pending' as const, submitted_at: '2026-01-01T00:00:00Z' }
      vi.spyOn(apiClient, 'post').mockResolvedValue(pending)
      const result = await onboarding.submitWholesale()
      expect(apiClient.post).toHaveBeenCalledWith('/listings/onboarding/wholesale/submit', undefined, undefined)
      expect(result).toEqual(pending)
    })

    it('rejects with 422 incomplete and keeps the sections', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(
        new APIError(422, { error: 'incomplete', message: 'Incomplete.' }, { error: 'incomplete', sections: application.sections }),
      )
      await expect(onboarding.submitWholesale()).rejects.toMatchObject({ status: 422, code: 'incomplete', body: { sections: application.sections } })
    })
  })
})
