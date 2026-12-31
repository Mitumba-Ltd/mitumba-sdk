import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { StoresModule, shopsNotTakingOrders, stepUpRequired } from './stores'

describe('StoresModule', () => {
  let apiClient: APIClient
  let storesModule: StoresModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    storesModule = new StoresModule(apiClient)
  })

  describe('list', () => {
    it('calls GET /listings/stores with the directory params', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], cities: [], total: 0, page: 1, page_size: 20, has_more: false })
      await storesModule.list({ market: 'KE', q: 'thrift', city: 'nairobi', sort: 'newest', page: 2 })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores', { market: 'KE', q: 'thrift', city: 'nairobi', sort: 'newest', page: 2 }, undefined)
      await storesModule.list()
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores', undefined, undefined)
    })
  })

  describe('getBySlug', () => {
    it('calls GET /listings/stores/:slug', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({})
      await storesModule.getBySlug('my-store')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/my-store', undefined, undefined)
    })
  })

  describe('follow', () => {
    it('calls POST /listings/stores/:storeId/follow', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ ok: true })
      await storesModule.follow('store_1')
      expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/follow', undefined, undefined)
    })
  })

  describe('unfollow', () => {
    it('calls DELETE /listings/stores/:storeId/follow', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      await storesModule.unfollow('store_1')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/stores/store_1/follow', undefined, undefined)
    })
  })

  describe('getListings', () => {
    it('calls GET /listings/stores/:storeId/listings with page', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await storesModule.getListings('store_1', 2)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/listings', { page: 2 }, undefined)
    })

    it('calls GET /listings/stores/:storeId/listings without page', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await storesModule.getListings('store_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/listings', undefined, undefined)
    })
  })

  describe('getMyStores', () => {
    it('calls GET /listings/stores/mine', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await storesModule.getMyStores()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/mine', undefined, undefined)
    })
  })

  describe('getMyShops', () => {
    it('calls GET /listings/shops/mine', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await expect(storesModule.getMyShops()).resolves.toEqual({ data: [] })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/shops/mine', undefined, undefined)
    })
  })

  describe('getShopHistory', () => {
    it('calls GET /listings/shops/history', async () => {
      const history = { was_on_team: true, last_left: { kind: 'retail', id: 's1', name: 'Kibera Threads', at: '2027-01-01T00:00:00.000Z' }, closed_shops: [] }
      vi.spyOn(apiClient, 'get').mockResolvedValue(history)
      await expect(storesModule.getShopHistory()).resolves.toEqual(history)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/shops/history', undefined, undefined)
    })
  })

  describe('getOverview', () => {
    it('calls GET /listings/shops/:kind/:id/overview', async () => {
      const overview = { kind: 'retail', store_id: 's 1', role: 'owner', is_team_member: false, can_see_money: true, team_count: 2, sales: null, views: null }
      vi.spyOn(apiClient, 'get').mockResolvedValue(overview)
      await expect(storesModule.getOverview('retail', 's 1')).resolves.toBe(overview)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/shops/retail/s%201/overview', undefined, undefined)
      await storesModule.getOverview('wholesale', 'ws1')
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/shops/wholesale/ws1/overview', undefined, undefined)
    })
  })

  describe('getSectionCounts', () => {
    it('calls GET /listings/shops/:kind/:storeId/counts', async () => {
      const counts = { kind: 'wholesale', store_id: 'ws 1', orders: null, unread_threads: null, drafts: 1, quotes_to_answer: 2, collections_today: 0, as_of: '2027-01-10T09:00:00.000Z' }
      vi.spyOn(apiClient, 'get').mockResolvedValue(counts)
      await expect(storesModule.getSectionCounts('wholesale', 'ws 1')).resolves.toEqual(counts)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/shops/wholesale/ws%201/counts', undefined, undefined)
    })
  })

  describe('getFollowing', () => {
    it('calls GET /listings/stores/following', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], page: 1, page_size: 24 })
      await storesModule.getFollowing({ page: 2 })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/following', { page: 2 }, undefined)
      await storesModule.getFollowing({ peek: true })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/following', { peek: 1 }, undefined)
      await storesModule.getFollowing()
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/following', {}, undefined)
    })
  })

  describe('follow settings', () => {
    it('reads and updates a shop\'s follow settings', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ store_id: 's 1', new_pieces: true, price_drops: true, shop_news: true })
      vi.spyOn(apiClient, 'put').mockResolvedValue({ store_id: 's 1', new_pieces: true, price_drops: false, shop_news: true })
      await storesModule.getFollowSettings('s 1')
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/s%201/follow-settings', undefined, undefined)
      expect((await storesModule.updateFollowSettings('s 1', { price_drops: false })).price_drops).toBe(false)
      expect(apiClient.put).toHaveBeenLastCalledWith('/listings/stores/s%201/follow-settings', { price_drops: false }, undefined)
    })
  })

  describe('create', () => {
    it('calls POST /listings/stores', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'store_1', slug: 'my-store' })
      const input = { name: 'My Store', slug: 'my-store', description: 'A cool store' }
      await storesModule.create(input)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/stores', input, undefined)
    })
  })

  describe('update', () => {
    it('calls PUT /listings/stores/:storeId', async () => {
      vi.spyOn(apiClient, 'put').mockResolvedValue({ ok: true })
      await storesModule.update('store_1', { name: 'New Name', tagline: 'Fresh' })
      expect(apiClient.put).toHaveBeenCalledWith('/listings/stores/store_1', { name: 'New Name', tagline: 'Fresh' }, undefined)
    })
  })

  describe('getStats', () => {
    it('calls GET /listings/stores/:storeId/stats', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ listings: 10, orders: 5, revenue: 50000, followers: 20 })
      await storesModule.getStats('store_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/stats', undefined, undefined)
    })
  })

  describe('getSettings', () => {
    it('calls GET /listings/stores/:storeId/settings', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({})
      await storesModule.getSettings('store_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/settings', undefined, undefined)
    })
  })

  describe('verification', () => {
    it('reads with GET and submits a document id with POST /listings/stores/:storeId/verification', async () => {
      const view = { status: 'pending', submitted_at: 't', decided_at: null, note: null, document_id: 'doc_a', legacy_document: false }
      vi.spyOn(apiClient, 'get').mockResolvedValue(view)
      vi.spyOn(apiClient, 'post').mockResolvedValue(view)
      expect(await storesModule.getVerification('store_1')).toEqual(view)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/verification', undefined, undefined)
      expect(await storesModule.submitVerification('store_1', 'doc_a')).toEqual(view)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/verification', { document_id: 'doc_a' }, undefined)
    })
  })

  describe('updateSettings', () => {
    it('calls PUT /listings/stores/:storeId/settings', async () => {
      vi.spyOn(apiClient, 'put').mockResolvedValue({ ok: true })
      const input = { shipping_type: 'flat' as const, flat_rate: 200 }
      await storesModule.updateSettings('store_1', input)
      expect(apiClient.put).toHaveBeenCalledWith('/listings/stores/store_1/settings', input, undefined)
    })
  })

  describe('getAnalytics', () => {
    it('calls GET /listings/stores/:storeId/analytics with period', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({})
      await storesModule.getAnalytics('store_1', 'weekly')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/analytics', { period: 'weekly' }, undefined)
    })

    it('calls GET /listings/stores/:storeId/analytics without period', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({})
      await storesModule.getAnalytics('store_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/analytics', undefined, undefined)
    })
  })

  describe('uploadLogo', () => {
    it('calls POST /listings/stores/:storeId/logo with FormData', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ url: 'https://cdn.mitumba.stanl.ink/logo.png' })
      const file = new Blob(['img'], { type: 'image/png' })
      const result = await storesModule.uploadLogo('store_1', file)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/logo', expect.any(FormData), undefined)
      expect(result).toEqual({ url: 'https://cdn.mitumba.stanl.ink/logo.png' })
    })
  })

  describe('uploadBanner', () => {
    it('calls POST /listings/stores/:storeId/banner with FormData', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ url: 'https://cdn.mitumba.stanl.ink/banner.jpg' })
      const file = new Blob(['img'], { type: 'image/jpeg' })
      const result = await storesModule.uploadBanner('store_1', file)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/banner', expect.any(FormData), undefined)
      expect(result).toEqual({ url: 'https://cdn.mitumba.stanl.ink/banner.jpg' })
    })
  })

  describe('uploadShareCard', () => {
    it('calls PUT /listings/stores/:storeId/share-card with the card and its fingerprint', async () => {
      const card = { url: 'https://cdn.mitumba.stanl.ink/stores/store_1/share-card-0123456789abcdef.png', fingerprint: '0123456789abcdef' }
      vi.spyOn(apiClient, 'put').mockResolvedValue(card)
      const file = new Blob(['png'], { type: 'image/png' })
      const result = await storesModule.uploadShareCard('store_1', file, '0123456789abcdef')
      expect(apiClient.put).toHaveBeenCalledWith('/listings/stores/store_1/share-card', expect.any(FormData), undefined)
      const form = vi.mocked(apiClient.put).mock.calls[0]![1] as FormData
      expect(form.get('fingerprint')).toBe('0123456789abcdef')
      expect(form.get('file')).toBeInstanceOf(Blob)
      expect(result).toEqual(card)
    })

    it('surfaces a stale card refusal', async () => {
      vi.spyOn(apiClient, 'put').mockRejectedValue(new APIError(409, { error: 'share_card_stale', message: 'The store changed since this card was drawn.' }, { error: 'share_card_stale', current_fingerprint: 'fedcba9876543210' }))
      await expect(storesModule.uploadShareCard('store_1', new Blob(['png']), '0123456789abcdef')).rejects.toMatchObject({ status: 409, code: 'share_card_stale' })
    })
  })

  describe('delete', () => {
    it('calls DELETE /listings/stores/:storeId', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      const result = await storesModule.delete('store_1')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/stores/store_1', undefined, undefined)
      expect(result).toEqual({ ok: true })
    })
  })
})

describe('StoresModule earnings and payout destinations', () => {
  let apiClient: APIClient
  let stores: StoresModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    stores = new StoresModule(apiClient)
  })

  it('reads the earnings summary, the entries with filters, and one payout', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({})
    await stores.getEarnings('store 1')
    expect(apiClient.get).toHaveBeenCalledWith('/orders/stores/store%201/earnings', undefined, undefined)
    await stores.getEarningsEntries('store_1', { state: 'sent', page: 2 })
    expect(apiClient.get).toHaveBeenCalledWith('/orders/stores/store_1/earnings/entries', { state: 'sent', page: 2 }, undefined)
    await stores.getEarningsEntries('store_1')
    expect(apiClient.get).toHaveBeenCalledWith('/orders/stores/store_1/earnings/entries', undefined, undefined)
    await stores.getPayout('store_1', 'payout/1')
    expect(apiClient.get).toHaveBeenCalledWith('/orders/stores/store_1/payouts/payout%2F1', undefined, undefined)
  })

  it('reads and changes payout destinations', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({})
    vi.spyOn(apiClient, 'post').mockResolvedValue({})
    vi.spyOn(apiClient, 'delete').mockResolvedValue({})
    await stores.getPayoutDestinations('store_1')
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/payout-destinations', undefined, undefined)
    const input = { method: 'mpesa_mobile' as const, phone: '0712345678', make_default: true }
    await stores.addPayoutDestination('store_1', input)
    expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/payout-destinations', input, undefined)
    const airtel = { method: 'airtel_mobile' as const, phone: '0733412456' }
    await stores.addPayoutDestination('store_1', airtel)
    expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/payout-destinations', airtel, undefined)
    await stores.setDefaultPayoutDestination('store_1', 'd1')
    expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/payout-destinations/d1/default', undefined, undefined)
    await stores.cancelPendingDefault('store_1', 'd1')
    expect(apiClient.delete).toHaveBeenCalledWith('/listings/stores/store_1/payout-destinations/d1/default', undefined, undefined)
    await stores.removePayoutDestination('store_1', 'd1')
    expect(apiClient.delete).toHaveBeenCalledWith('/listings/stores/store_1/payout-destinations/d1', undefined, undefined)
  })

  it('passes errors through', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(403, { error: 'step_up_required' }))
    await expect(stores.addPayoutDestination('store_1', { method: 'mpesa_till', till_number: '123456' })).rejects.toMatchObject({ code: 'step_up_required' })
  })

  it('tells a step-up refusal apart from other errors', () => {
    expect(stepUpRequired(new APIError(403, { error: 'step_up_required' }))).toBe(true)
    expect(stepUpRequired(new APIError(403, { error: 'store_forbidden' }))).toBe(false)
    expect(stepUpRequired(new Error('step_up_required'))).toBe(false)
  })
})

describe('StoresModule teams and shop limits', () => {
  let apiClient: APIClient
  let stores: StoresModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    stores = new StoresModule(apiClient)
    vi.spyOn(apiClient, 'get').mockResolvedValue({})
    vi.spyOn(apiClient, 'post').mockResolvedValue({})
    vi.spyOn(apiClient, 'patch').mockResolvedValue({})
    vi.spyOn(apiClient, 'delete').mockResolvedValue({})
  })

  it('reads and changes the team', async () => {
    await stores.getMembers('s 1')
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/s%201/members', undefined, undefined)
    await stores.changeMemberRole('s1', 'm/1', 'stock')
    expect(apiClient.patch).toHaveBeenCalledWith('/listings/stores/s1/members/m%2F1', { role: 'stock' }, undefined)
    await stores.removeMember('s1', 'm1')
    expect(apiClient.delete).toHaveBeenCalledWith('/listings/stores/s1/members/m1', undefined, undefined)
    await stores.leave('s1')
    expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/s1/leave', undefined, undefined)
    await stores.getAuditLog('s1', { page: 2 })
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/s1/audit', { page: 2 }, undefined)
  })

  it('reads the audit log by cursor, with the member and kind filters, and lists the kinds', async () => {
    await stores.getAuditLog('s1')
    expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/s1/audit', undefined, undefined)
    await stores.getAuditLog('s 1', { cursor: 'abc', limit: 5, actor_id: 'm1', action: ['listing.updated', 'member.joined'] })
    expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/s%201/audit', { cursor: 'abc', limit: 5, actor_id: 'm1', action: 'listing.updated,member.joined' }, undefined)
    await stores.getAuditLog('s1', { action: 'store.closed', actor_id: undefined })
    expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/s1/audit', { action: 'store.closed' }, undefined)
    await stores.getAuditLog('s1', { action: [] })
    expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/s1/audit', {}, undefined)
    await stores.getAuditActions('s1')
    expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/s1/audit/actions', undefined, undefined)
  })

  it('reads the categories the shop listed in lately', async () => {
    await stores.getRecentCategories('s1')
    expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/s1/recent-categories', undefined, undefined)
    await stores.getRecentCategories('s 1', { limit: 3 })
    expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/s%201/recent-categories', { limit: 3 }, undefined)
  })

  it('invites, lists and revokes from the shop', async () => {
    const input = { address: 'a@example.com', role: 'support' as const }
    await stores.invite('s1', input)
    expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/s1/invitations', input, undefined)
    await stores.getInvitations('s1')
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/s1/invitations', undefined, undefined)
    await stores.revokeInvitation('s1', 'i1')
    expect(apiClient.delete).toHaveBeenCalledWith('/listings/stores/s1/invitations/i1', undefined, undefined)
  })

  it('answers invitations received', async () => {
    await stores.getReceivedInvitations()
    expect(apiClient.get).toHaveBeenCalledWith('/listings/store-invitations', undefined, undefined)
    await stores.acceptInvitation('i 1')
    expect(apiClient.post).toHaveBeenCalledWith('/listings/store-invitations/i%201/accept', undefined, undefined)
    await stores.declineInvitation('i1')
    expect(apiClient.post).toHaveBeenCalledWith('/listings/store-invitations/i1/decline', undefined, undefined)
  })

  it('reads the shop limit and asks for more', async () => {
    await stores.getStoreLimit()
    expect(apiClient.get).toHaveBeenCalledWith('/listings/store-limit-request', undefined, undefined)
    const input = { requested_limit: 8, reason: 'I run several stalls and need a shop for each of them.' }
    await stores.requestStoreLimit(input)
    expect(apiClient.post).toHaveBeenCalledWith('/listings/store-limit-request', input, undefined)
  })

  it('passes refusals through', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(409, { error: 'phone_not_verified' }))
    await expect(stores.acceptInvitation('i1')).rejects.toMatchObject({ code: 'phone_not_verified' })
    vi.spyOn(apiClient, 'patch').mockRejectedValue(new APIError(403, { error: 'role_not_allowed' }))
    await expect(stores.changeMemberRole('s1', 'm1', 'manager')).rejects.toMatchObject({ code: 'role_not_allowed' })
  })
})

describe('StoresModule inventory', () => {
  it('reads the shop team inventory with filters, and passes refusals through', async () => {
    const apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const stores = new StoresModule(apiClient)
    const page = { data: [], counts: { draft: 1, active: 2, sold: 0, removed: 0 }, page: 1, page_size: 24, has_more: false }
    vi.spyOn(apiClient, 'get').mockResolvedValue(page)
    expect(await stores.getInventory('s 1', { status: 'draft', q: 'jacket', page: 2 })).toEqual(page)
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/s%201/inventory', { status: 'draft', q: 'jacket', page: 2 }, undefined)
    await stores.getInventory('s1', { sort: 'price_asc' })
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/s1/inventory', { sort: 'price_asc' }, undefined)
    await stores.getInventory('s1')
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/s1/inventory', undefined, undefined)
    vi.spyOn(apiClient, 'get').mockRejectedValue(new APIError(403, { error: 'store_forbidden' }))
    await expect(stores.getInventory('s1')).rejects.toMatchObject({ code: 'store_forbidden' })
  })
})

describe('StoresModule inventory activity fields', () => {
  it('passes the per-item activity through unchanged', async () => {
    const apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const stores = new StoresModule(apiClient)
    const item = { id: 'a', category_name: 'Dresses', last_order_at: null, views_7d: 12, saves_7d: 3 }
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [item], counts: { draft: 0, active: 1, sold: 0, removed: 0 }, page: 1, page_size: 24, has_more: false })
    const page = await stores.getInventory('s1')
    expect(page.data[0]).toMatchObject({ views_7d: 12, saves_7d: 3 })
  })
})

describe('StoresModule bulk listing update', () => {
  it('posts the ids and the change to the shop, with the id encoded, and returns the per-piece results', async () => {
    const apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const stores = new StoresModule(apiClient)
    const result = { results: [{ id: 'a', ok: true, status: 'sold' }, { id: 'b', ok: false, error: 'invalid_transition' }], updated: 1 }
    vi.spyOn(apiClient, 'post').mockResolvedValue(result)
    const input = { listing_ids: ['a', 'b'], status: 'sold' as const }
    expect(await stores.bulkUpdateListings('s 1', input)).toEqual(result)
    expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/s%201/listings/bulk', input, undefined)
    vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(403, { error: 'store_forbidden' }))
    await expect(stores.bulkUpdateListings('s1', { listing_ids: ['a'], price: 900 })).rejects.toMatchObject({ code: 'store_forbidden' })
  })
  it('sends a percent and a rounding step and returns old and new prices, the skips and the floor', async () => {
    const apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const stores = new StoresModule(apiClient)
    const result = {
      results: [{ id: 'a', ok: true, status: 'active', old_price: 1000, new_price: 900 }, { id: 'b', ok: false, error: 'under_floor', old_price: 54, new_price: 49 }],
      updated: 1, skipped: 1, percent: -10, round_to: 10, floor: 50,
    }
    vi.spyOn(apiClient, 'post').mockResolvedValue(result)
    const input = { listing_ids: ['a', 'b'], percent: -10, round_to: 10 }
    const answer = await stores.bulkUpdateListings('s1', input)
    expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/s1/listings/bulk', input, undefined)
    expect(answer.results[1]).toMatchObject({ error: 'under_floor', new_price: 49 })
    expect(answer.floor).toBe(50)
  })

})

describe('StoresModule away mode', () => {
  it('reads, sets and clears the away state', async () => {
    const apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const stores = new StoresModule(apiClient)
    const away = { accepting_orders: false, away_until: '2026-12-10T00:00:00.000Z', away_since: '2026-12-03T00:00:00.000Z', paused_until: null, open_orders: 0 }
    vi.spyOn(apiClient, 'get').mockResolvedValue(away)
    vi.spyOn(apiClient, 'put').mockResolvedValue(away)
    vi.spyOn(apiClient, 'delete').mockResolvedValue({ ...away, accepting_orders: true, away_until: null, away_since: null })
    expect(await stores.getAway('s 1')).toEqual(away)
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/s%201/away', undefined, undefined)
    expect(await stores.setAway('s1', away.away_until)).toEqual(away)
    expect(apiClient.put).toHaveBeenCalledWith('/listings/stores/s1/away', { until: away.away_until }, undefined)
    expect((await stores.returnFromAway('s1')).accepting_orders).toBe(true)
    expect(apiClient.delete).toHaveBeenCalledWith('/listings/stores/s1/away', undefined, undefined)
  })

  it('reads which shops an error says take no orders, from the cart or from checkout', () => {
    const cartAway = new APIError(409, { error: 'store_away' }, { error: 'store_away', store_id: 's1', away_until: '2026-12-10T00:00:00.000Z', paused_until: null })
    expect(shopsNotTakingOrders(cartAway)).toEqual([{ store_id: 's1', reason: 'store_away', until: '2026-12-10T00:00:00.000Z' }])
    const cartPaused = new APIError(409, { error: 'store_paused' }, { error: 'store_paused', store_id: 's1', away_until: null, paused_until: '2026-12-09T00:00:00.000Z' })
    expect(shopsNotTakingOrders(cartPaused)).toEqual([{ store_id: 's1', reason: 'store_paused', until: '2026-12-09T00:00:00.000Z' }])
    const stores = [{ store_id: 's1', reason: 'store_away' as const, until: 'a' }, { store_id: 's2', reason: 'store_paused' as const, until: 'b' }]
    expect(shopsNotTakingOrders(new APIError(409, { error: 'store_away' }, { error: 'store_away', stores }))).toEqual(stores)
    expect(shopsNotTakingOrders(new APIError(409, { error: 'store_away' }))).toEqual([{ store_id: null, reason: 'store_away', until: null }])
    expect(shopsNotTakingOrders(new APIError(409, { error: 'listing_unavailable' }))).toEqual([])
    expect(shopsNotTakingOrders(new Error('offline'))).toEqual([])
  })
})

describe('store sections', () => {
  it('reads the sections, and one section by key and page', async () => {
    const api = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const module = new StoresModule(api)
    const get = vi.spyOn(api, 'get').mockResolvedValue({ sections: [], total: 0, more_sections: 0 })
    await module.getSections('shop 1')
    await module.getSection('shop 1', 'outerwear')
    await module.getSection('shop 1', 'new', 2)
    expect(get).toHaveBeenNthCalledWith(1, '/listings/stores/shop%201/sections', undefined, undefined)
    expect(get).toHaveBeenNthCalledWith(2, '/listings/stores/shop%201/sections', { section: 'outerwear' }, undefined)
    expect(get).toHaveBeenNthCalledWith(3, '/listings/stores/shop%201/sections', { section: 'new', page: 2 }, undefined)
  })
})

