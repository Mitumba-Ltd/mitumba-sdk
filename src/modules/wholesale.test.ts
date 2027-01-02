import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { WholesaleModule, WHOLESALE_STORE_HEADER, forWholesaleStore } from './wholesale'
import { MemoryTokenStore } from '../token-store'

describe('WholesaleModule', () => {
  let apiClient: APIClient
  let wholesale: WholesaleModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    wholesale = new WholesaleModule(apiClient)
  })

  describe('getWholesaleStore', () => {
    it('calls GET /listings/wholesale/store', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ store: null })
      await wholesale.getWholesaleStore()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/store', undefined, undefined)
    })
  })

  describe('saveWholesaleStore', () => {
    it('calls POST /listings/wholesale/store', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'ws_1' })
      await wholesale.saveWholesaleStore({ name: 'Bales Inc', origins: ['UK', 'US'] })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/wholesale/store', { name: 'Bales Inc', origins: ['UK', 'US'] }, undefined)
    })
  })

  describe('addDepot', () => {
    it('calls POST /listings/wholesale/store/depots', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'dep_1' })
      await wholesale.addDepot({ name: 'Nairobi Depot', city_id: 'nbi' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/wholesale/store/depots', { name: 'Nairobi Depot', city_id: 'nbi' }, undefined)
    })
  })

  describe('depot county', () => {
    it('sends region_id when adding a depot and returns it', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'dep_1', region_id: 'nairobi' })
      const result = await wholesale.addDepot({ name: 'Gikomba', region_id: 'nairobi', is_primary: true })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/wholesale/store/depots', { name: 'Gikomba', region_id: 'nairobi', is_primary: true }, undefined)
      expect(result).toEqual({ id: 'dep_1', region_id: 'nairobi' })
    })

    it('calls PATCH /listings/wholesale/store/depots/:id with the county', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ id: 'dep_1', region_id: 'mombasa' })
      const result = await wholesale.updateDepot('dep_1', { region_id: 'mombasa' })
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/wholesale/store/depots/dep_1', { region_id: 'mombasa' }, undefined)
      expect(result).toEqual({ id: 'dep_1', region_id: 'mombasa' })
    })

    it('clears the county with null', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ id: 'dep_1', region_id: null })
      await wholesale.updateDepot('dep_1', { region_id: null })
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/wholesale/store/depots/dep_1', { region_id: null }, undefined)
    })

    it('sends opening hours on add and update, and returns the week with its one-line text', async () => {
      const week = { mon: { open: '07:00', close: '19:00' }, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null }
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'dep_1', region_id: null, opening_hours: week, opening_hours_text: 'Mon 7:00-19:00' })
      const added = await wholesale.addDepot({ name: 'Gikomba', opening_hours: { mon: { open: '07:00', close: '19:00' } } })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/wholesale/store/depots', { name: 'Gikomba', opening_hours: { mon: { open: '07:00', close: '19:00' } } }, undefined)
      expect(added.opening_hours_text).toBe('Mon 7:00-19:00')
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ id: 'dep_1', region_id: null, opening_hours: null, opening_hours_text: null })
      const cleared = await wholesale.updateDepot('dep_1', { opening_hours: null })
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/wholesale/store/depots/dep_1', { opening_hours: null }, undefined)
      expect(cleared).toEqual({ id: 'dep_1', region_id: null, opening_hours: null, opening_hours_text: null })
    })

    it('passes invalid_region and depot_not_found through as an APIError', async () => {
      vi.spyOn(apiClient, 'patch').mockRejectedValueOnce(new APIError(400, { error: 'invalid_region', message: 'Choose one of the counties.' }))
      await expect(wholesale.updateDepot('dep_1', { region_id: 'atlantis' })).rejects.toMatchObject({ status: 400, code: 'invalid_region' })
      vi.spyOn(apiClient, 'patch').mockRejectedValueOnce(new APIError(404, { error: 'depot_not_found', message: 'Not found.' }))
      await expect(wholesale.updateDepot('dep_x', { region_id: null })).rejects.toMatchObject({ status: 404, code: 'depot_not_found' })
    })
  })

  describe('quoteBaleDelivery', () => {
    const option = {
      quote_id: 'bdq_1',
      carrier: 'pickup_mtaani',
      carrier_name: 'Pickup Mtaani',
      method: 'pickup_point',
      per_bale: { currency: 'KES', minor_units: 45000 },
      total: { currency: 'KES', minor_units: 90000 },
      eta_days: { min_days: 1, max_days: 3 },
      expires_at: '2026-12-11T10:00:00.000Z',
      hub: { node_id: 'n1', name: 'Kilimani', address: 'Argwings Kodhek Rd', latitude: -1.29, longitude: 36.78, opening_hours: '8-6' },
    }

    it('calls POST /logistics/bale-quotes with a saved address and returns the options', async () => {
      const answer = { options: [option], band: 'freight_50', pieces: 2, weight_kg: 45 }
      vi.spyOn(apiClient, 'post').mockResolvedValue(answer)
      const input = { bale_id: 'bale_1', variant_id: 'bv_1', qty: 2, address_id: 'addr_1' }
      expect(await wholesale.quoteBaleDelivery(input)).toEqual(answer)
      expect(apiClient.post).toHaveBeenCalledWith('/logistics/bale-quotes', input, undefined)
    })

    it('sends a destination point instead of an address', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ options: [], reason: 'not_served', pieces: 1, weight_kg: 45 })
      const input = { bale_id: 'bale_1', variant_id: 'bv_1', qty: 1, destination: { type: 'point' as const, latitude: -1.28, longitude: 36.82, region: 'Nairobi' } }
      await wholesale.quoteBaleDelivery(input)
      expect(apiClient.post).toHaveBeenCalledWith('/logistics/bale-quotes', input, undefined)
    })

    it('returns an unserved or too-heavy lane as a result, with a reason', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ options: [], reason: 'too_heavy', pieces: 1, weight_kg: 120 })
      const answer = await wholesale.quoteBaleDelivery({ bale_id: 'bale_1', variant_id: 'bv_1', qty: 1, address_id: 'addr_1' })
      expect(answer.options).toEqual([])
      expect(answer.reason).toBe('too_heavy')
    })

    it.each([
      [400, 'invalid_input'],
      [404, 'bale_not_found'],
      [404, 'variant_not_found'],
      [404, 'address_not_found'],
      [409, 'origin_not_set'],
      [409, 'bale_weight_invalid'],
    ])('passes %i %s through as an APIError', async (status, code) => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(status, { error: code, message: 'No.' }))
      await expect(wholesale.quoteBaleDelivery({ bale_id: 'b', variant_id: 'v', qty: 1, address_id: 'a' })).rejects.toMatchObject({ status, code })
    })
  })

  describe('removeDepot', () => {
    it('calls DELETE /listings/wholesale/store/depots/:id', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      await wholesale.removeDepot('dep_1')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/wholesale/store/depots/dep_1', undefined, undefined)
    })
  })

  describe('createBale', () => {
    it('calls POST /listings/bales', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'bale_1' })
      const input = { title: 'Mixed Denim', category: 'denim', grade: 'A' as const, weight_kg: 45, price_minor: 15000 }
      await wholesale.createBale(input)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bales', input, undefined)
    })
  })

  describe('getBale', () => {
    it('calls GET /listings/bales/:id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({})
      await wholesale.getBale('bale_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/bales/bale_1', undefined, undefined)
    })
  })

  describe('updateBale', () => {
    it('calls PATCH /listings/bales/:id', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ ok: true })
      await wholesale.updateBale('bale_1', { price_minor: 12000 })
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/bales/bale_1', { price_minor: 12000 }, undefined)
    })
  })

  describe('removeBale', () => {
    it('calls DELETE /listings/bales/:id', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      await wholesale.removeBale('bale_1')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/bales/bale_1', undefined, undefined)
    })
  })

  describe('myBales', () => {
    it('calls GET /listings/wholesale/mine/bales', async () => {
      const body = { data: [{ id: 'b1', cover_image_url: null, order_count: 3, open_order_count: 1, low_stock: true, weight_kg_min: 45, weight_kg_max: 60, view_count: 0, views_7d: 0 }], low_stock_threshold: 2 }
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)
      expect(await wholesale.myBales()).toEqual(body)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/mine/bales', undefined, undefined)
    })

    it('sends the sort as a query parameter and keeps the request options', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [{ id: 'b1', view_count: 5, views_7d: 2 }], low_stock_threshold: 2 })
      const signal = new AbortController().signal
      const result = await wholesale.myBales({ sort: 'views', signal })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/mine/bales', { sort: 'views' }, { signal })
      expect(result.data[0]?.views_7d).toBe(2)
    })
  })

  describe('wholesaleFeed', () => {
    it('calls GET /listings/wholesale/feed with params', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], limit: 20, offset: 0 })
      await wholesale.wholesaleFeed({ grade: 'A', category: 'denim' })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/feed', { grade: 'A', category: 'denim' }, undefined)
    })
  })

  describe('wholesaler page and bale alerts', () => {
    it('lists wholesalers with the given filters', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], total: 0, page: 1, page_size: 20, has_more: false })
      await wholesale.listWholesalers()
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/wholesale/wholesalers', {}, undefined)
      await wholesale.listWholesalers({ market: 'KE', q: 'alpha', page: 2, page_size: 10 })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/wholesale/wholesalers', { market: 'KE', q: 'alpha', page: 2, page_size: 10 }, undefined)
    })


    it('reads a wholesaler page by slug, encoding it', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ id: 'ws_1' })
      await wholesale.getWholesalerBySlug('otieno imports')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/wholesalers/otieno%20imports', undefined, undefined)
    })

    it('lists, creates, changes and removes alerts', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], total_new: 0, limit: 20 })
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'al_1' })
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ id: 'al_1' })
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      await wholesale.listBaleAlerts()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/alerts', undefined, undefined)
      const input = { label: 'Ladies tops', category_id: 'bale-ladies-tops', max_price_minor: 2_000_000, attributes: { grade: ['a'] } }
      await wholesale.createBaleAlert(input)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/wholesale/alerts', input, undefined)
      await wholesale.updateBaleAlert('al/1', { enabled: false })
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/wholesale/alerts/al%2F1', { enabled: false }, undefined)
      await wholesale.removeBaleAlert('al_1')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/wholesale/alerts/al_1', undefined, undefined)
    })

    it('marks alerts seen, all or some, and reads the bales of one alert', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ ok: true, seen_at: 't' })
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], limit: 24, offset: 0 })
      await wholesale.markBaleAlertsSeen()
      expect(apiClient.post).toHaveBeenLastCalledWith('/listings/wholesale/alerts/seen', {}, undefined)
      await wholesale.markBaleAlertsSeen(['al_1'])
      expect(apiClient.post).toHaveBeenLastCalledWith('/listings/wholesale/alerts/seen', { ids: ['al_1'] }, undefined)
      await wholesale.getBaleAlertBales('al_1', { new: true, limit: 12, offset: 24 })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/wholesale/alerts/al_1/bales', { new: 1, limit: 12, offset: 24 }, undefined)
      await wholesale.getBaleAlertBales('al_1')
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/wholesale/alerts/al_1/bales', {}, undefined)
    })
  })

  describe('createBaleOrder', () => {
    it('calls POST /listings/bale-orders', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'bo_1', total_minor: 15000, bpf_minor: 750, amount_due_minor: 15750 })
      await wholesale.createBaleOrder({ bale_id: 'bale_1', qty: 2, fulfillment: 'pickup' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-orders', { bale_id: 'bale_1', qty: 2, fulfillment: 'pickup' }, undefined)
    })
  })

  describe('createBaleOrder (courier)', () => {
    it('posts the delivery quote and address, and answers the freight', async () => {
      const created = { id: 'bo_2', variant_id: 'v1', qty: 2, pay_by: '2026-01-01T00:30:00Z', total_minor: 15000, bpf_minor: 750, amount_due_minor: 16350, freight_minor: 600 }
      vi.spyOn(apiClient, 'post').mockResolvedValue(created)
      const input = { bale_id: 'bale_1', qty: 2, fulfillment: 'courier' as const, delivery_quote_id: 'bq_1', address_id: 'addr_1' }
      const result = await wholesale.createBaleOrder(input)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-orders', input, undefined)
      expect(result.freight_minor).toBe(600)
    })

    it('rejects with the server error when the quote has expired', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new Error('bale_quote_expired'))
      await expect(wholesale.createBaleOrder({ bale_id: 'bale_1', fulfillment: 'courier', delivery_quote_id: 'bq_1', address_id: 'addr_1' })).rejects.toThrow('bale_quote_expired')
    })
  })

  describe('myBaleOrders', () => {
    it('calls GET /listings/bale-orders/mine', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await wholesale.myBaleOrders()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/bale-orders/mine', undefined, undefined)
    })
  })

  describe('incomingBaleOrders', () => {
    it('calls GET /listings/wholesale/orders', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await wholesale.incomingBaleOrders()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/orders', undefined, undefined)
    })
  })

  describe('order collection', () => {
    it('calls PUT and DELETE /listings/wholesale/orders/:id/collection', async () => {
      const slot = { starts_at: '2027-01-10T12:00:00.000Z', ends_at: '2027-01-10T13:00:00.000Z' }
      vi.spyOn(apiClient, 'put').mockResolvedValue({ order_id: 'bo_1', collection: { ...slot, set_at: '2027-01-10T08:00:00.000Z' } })
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ order_id: 'bo_1', collection: null })
      const set = await wholesale.setOrderCollection('bo_1', slot)
      expect(apiClient.put).toHaveBeenCalledWith('/listings/wholesale/orders/bo_1/collection', slot, undefined)
      expect(set.collection.starts_at).toBe(slot.starts_at)
      expect((await wholesale.clearOrderCollection('bo_1')).collection).toBeNull()
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/wholesale/orders/bo_1/collection', undefined, undefined)
    })
  })

  describe('counter-offers', () => {
    it('posts each counter-offer route', async () => {
      const post = vi.spyOn(apiClient, 'post').mockResolvedValue({})
      await wholesale.counterQuote('q 1', { unit_price: 15_000, note: 'Can you?' })
      await wholesale.acceptCounter('c1')
      await wholesale.declineCounter('c1')
      await wholesale.acceptBuyerCounter('c2')
      await wholesale.declineBuyerCounter('c2', { note: 'No' })
      await wholesale.counterBuyerCounter('c2', { unit_price: 15_800 })
      expect(post.mock.calls).toEqual([
        ['/listings/bale-quotes/q%201/counter', { unit_price: 15_000, note: 'Can you?' }, undefined],
        ['/listings/bale-counters/c1/accept', {}, undefined],
        ['/listings/bale-counters/c1/decline', {}, undefined],
        ['/listings/wholesale/counters/c2/accept', {}, undefined],
        ['/listings/wholesale/counters/c2/decline', { note: 'No' }, undefined],
        ['/listings/wholesale/counters/c2/counter', { unit_price: 15_800 }, undefined],
      ])
    })
  })

  describe('getBaleOrder', () => {
    it('calls GET /listings/bale-orders/:id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ id: 'bo_1', events: [] })
      await wholesale.getBaleOrder('bo_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/bale-orders/bo_1', undefined, undefined)
    })

    it("types the store's payout state, depot and tag data", async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({
        id: 'bo_1', events: [],
        payout: { state: 'buyer_window', amount_minor: 39010, releasable_from: '2026-12-05T08:00:00.000Z', paid_at: null },
        depot: { name: 'Gikomba depot', address: 'Row 4', county: 'Nairobi' },
        tags: { order_ref: 'bo_1', count: 2, bale_title: 'Jeans', variant_label: 'Grade A', weight_kg: 45, fulfillment: 'pickup', from: { name: 'Gikomba depot', address: 'Row 4', county: 'Nairobi' }, to: null },
      })
      const order = await wholesale.getBaleOrder('bo_1')
      expect(order.payout?.state).toBe('buyer_window')
      expect(order.depot?.county).toBe('Nairobi')
      expect(order.tags?.count).toBe(2)
    })
  })

  describe('transitionBaleOrder', () => {
    it('calls POST /listings/bale-orders/:id/transition', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ ok: true, status: 'confirmed' })
      await wholesale.transitionBaleOrder('bo_1', 'confirm')
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-orders/bo_1/transition', { action: 'confirm' }, undefined)
    })
  })

  describe('presignBaleImage', () => {
    it('calls POST /listings/bales/:id/images/presign with the slot index', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ r2_key: 'key', image_id: 'img_1' })
      const result = await wholesale.presignBaleImage('b_1', 2)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bales/b_1/images/presign', { index: 2 }, undefined)
      expect(result).toEqual({ r2_key: 'key', image_id: 'img_1' })
    })

    it('propagates server errors', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new Error('not_found'))
      await expect(wholesale.presignBaleImage('missing', 0)).rejects.toThrow('not_found')
    })
  })

  describe('uploadBaleImage', () => {
    it('calls POST /listings/bales/:id/images/upload with FormData', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ r2_key: 'key', image_id: 'img_1', url: 'https://cdn.mitumba.stanl.ink/key' })
      const file = new Blob(['test'], { type: 'image/png' })
      const result = await wholesale.uploadBaleImage('b_1', file, 0)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bales/b_1/images/upload', expect.any(FormData), undefined)
      expect(result).toEqual({ r2_key: 'key', image_id: 'img_1', url: 'https://cdn.mitumba.stanl.ink/key' })
    })
  })

  describe('removeBaleImage', () => {
    it('calls DELETE /listings/bales/:id/images/:index', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      const result = await wholesale.removeBaleImage('b_1', 2)
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/bales/b_1/images/2', undefined, undefined)
      expect(result).toEqual({ ok: true })
    })

    it('propagates server errors', async () => {
      vi.spyOn(apiClient, 'delete').mockRejectedValue(new Error('not_found'))
      await expect(wholesale.removeBaleImage('missing', 0)).rejects.toThrow('not_found')
    })
  })

  describe('getAnalytics', () => {
    it('calls GET /listings/wholesale/analytics with the period', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ revenue: [], orders_breakdown: [], top_bales: [], totals: { bales: 0, orders: 0, revenue: 0 } })
      await wholesale.getAnalytics('weekly')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/analytics', { period: 'weekly' }, undefined)
    })

    it('omits the period when not given', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ revenue: [], orders_breakdown: [], top_bales: [], totals: { bales: 0, orders: 0, revenue: 0 } })
      await wholesale.getAnalytics()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/analytics', undefined, undefined)
    })

    it('propagates server errors', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('forbidden'))
      await expect(wholesale.getAnalytics()).rejects.toThrow('forbidden')
    })
  })

  describe('getEarnings', () => {
    it('calls GET /listings/wholesale/earnings', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], totals: {} })
      await wholesale.getEarnings()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/earnings', undefined, undefined)
    })
  })

  describe('team', () => {
    it('calls the wholesale team routes, encoding ids', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      vi.spyOn(apiClient, 'post').mockResolvedValue({ ok: true })
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ ok: true })
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      await wholesale.myStores()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/my-stores', undefined, undefined)
      await wholesale.getMembers('ws 1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/stores/ws%201/members', undefined, undefined)
      await wholesale.changeMemberRole('ws1', 'm/1', 'stock')
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/wholesale/stores/ws1/members/m%2F1', { role: 'stock' }, undefined)
      await wholesale.removeMember('ws1', 'm1')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/wholesale/stores/ws1/members/m1', undefined, undefined)
      await wholesale.leave('ws1')
      expect(apiClient.post).toHaveBeenCalledWith('/listings/wholesale/stores/ws1/leave', undefined, undefined)
      await wholesale.invite('ws1', { address: 'a@example.com', role: 'fulfilment' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/wholesale/stores/ws1/invitations', { address: 'a@example.com', role: 'fulfilment' }, undefined)
      await wholesale.getInvitations('ws1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/stores/ws1/invitations', undefined, undefined)
      await wholesale.revokeInvitation('ws1', 'i1')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/wholesale/stores/ws1/invitations/i1', undefined, undefined)
      await wholesale.getAuditLog('ws1', { page: 2 })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/stores/ws1/audit', { page: 2 }, undefined)
      await wholesale.getAuditLog('ws1', { cursor: 'c', limit: 10, actor_id: 'm1', action: ['a.b', 'c.d'] })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/wholesale/stores/ws1/audit', { cursor: 'c', limit: 10, actor_id: 'm1', action: 'a.b,c.d' }, undefined)
      await wholesale.getAuditActions('ws1')
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/wholesale/stores/ws1/audit/actions', undefined, undefined)
    })

    it('names the wholesale store in request options, keeping other headers', () => {
      expect(forWholesaleStore('ws1')).toEqual({ headers: { [WHOLESALE_STORE_HEADER]: 'ws1' } })
      const signal = new AbortController().signal
      expect(forWholesaleStore('ws2', { signal, headers: { 'X-Other': '1' } })).toEqual({ signal, headers: { 'X-Other': '1', 'X-Mitumba-Wholesale-Store-Id': 'ws2' } })
    })
  })
})

describe('WholesaleModule away mode and logo', () => {
  it('reads, sets and ends away mode and uploads the logo on the store routes', async () => {
    const away = { accepting_orders: false, away_until: '2027-01-10T00:00:00.000Z', away_since: '2027-01-01T00:00:00.000Z', paused_until: null, open_orders: 0 }
    const client = { get: vi.fn().mockResolvedValue(away), put: vi.fn().mockResolvedValue(away), delete: vi.fn().mockResolvedValue(away), post: vi.fn().mockResolvedValue({ url: 'https://cdn/x.webp' }) }
    const module = new WholesaleModule(client as never)
    expect(await module.getAway('ws 1')).toBe(away)
    expect(client.get).toHaveBeenCalledWith('/listings/wholesale/stores/ws%201/away', undefined, undefined)
    await module.setAway('ws_1', away.away_until)
    expect(client.put).toHaveBeenCalledWith('/listings/wholesale/stores/ws_1/away', { until: away.away_until }, undefined)
    await module.returnFromAway('ws_1')
    expect(client.delete).toHaveBeenCalledWith('/listings/wholesale/stores/ws_1/away', undefined, undefined)
    const file = new Blob(['x'])
    expect(await module.uploadLogo('ws_1', file)).toEqual({ url: 'https://cdn/x.webp' })
    expect(client.post.mock.calls[0]![0]).toBe('/listings/wholesale/stores/ws_1/logo')
    expect(client.post.mock.calls[0]![1]).toBeInstanceOf(FormData)
  })
})
