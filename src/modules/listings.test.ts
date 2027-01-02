import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { ListingsModule, mustUseVariants, notReadyToPublish } from './listings'
import { AUDIENCE_SEARCH_TABS, AUDIENCE_SEARCH_TAB_LABELS, REPLY_TIME_BUCKETS, REPLY_TIME_LABELS } from '../types'

describe('ListingsModule', () => {
  let apiClient: APIClient
  let listingsModule: ListingsModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    listingsModule = new ListingsModule(apiClient)
  })

  describe('getFeed', () => {
    it('calls GET /listings/feed with params', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      const params = { city_id: 'nbi', min_price: 100 }
      
      await listingsModule.getFeed(params)
      
      expect(apiClient.get).toHaveBeenCalledWith('/listings/feed', params, undefined)
    })
  })

  describe('getById', () => {
    it('calls GET /listings/:id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({})
      await listingsModule.getById('123')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/123', undefined, undefined)
    })
  })

  describe('create', () => {
    it('calls POST /listings', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({})
      const input = { title: 'Test', category_id: 'cat1', city_id: 'nbi', price: 100, condition: 'new' as const }
      await listingsModule.create(input)
      expect(apiClient.post).toHaveBeenCalledWith('/listings', input, undefined)
    })

    it('sends tags on create and edit, and reads them back on the detail', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({})
      vi.spyOn(apiClient, 'put').mockResolvedValue({})
      vi.spyOn(apiClient, 'get').mockResolvedValue({ id: 'l1', tags: ['denim'] })
      await listingsModule.create({ title: 'Test', category_id: 'cat1', city_id: 'nbi', price: 100, condition: 'new', tags: ['denim', 'vintage'] })
      expect(apiClient.post).toHaveBeenCalledWith('/listings', expect.objectContaining({ tags: ['denim', 'vintage'] }), undefined)
      await listingsModule.update('l1', { tags: [] })
      expect(apiClient.put).toHaveBeenCalledWith('/listings/l1', { tags: [] }, undefined)
      const detail = await listingsModule.getById('l1')
      expect(detail.tags).toEqual(['denim'])
    })
  })

  describe('a brand or model typed by the seller', () => {
    it('is sent as the text on create and edit, and read back in the same shape', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({})
      vi.spyOn(apiClient, 'put').mockResolvedValue({})
      vi.spyOn(apiClient, 'get').mockResolvedValue({ id: 'l1', attributes: { brand: 'Kiatu Bora', model: 'Flex 2' } })
      await listingsModule.create({ title: 'Test', category_id: 'sneakers', city_id: 'nbi', price: 100, condition: 'good', attributes: { brand: 'Kiatu Bora', model: 'Flex 2' } })
      expect(apiClient.post).toHaveBeenCalledWith('/listings', expect.objectContaining({ attributes: { brand: 'Kiatu Bora', model: 'Flex 2' } }), undefined)
      await listingsModule.update('l1', { attributes: { brand: 'naiki', model: null } })
      expect(apiClient.put).toHaveBeenCalledWith('/listings/l1', { attributes: { brand: 'naiki', model: null } }, undefined)
      expect((await listingsModule.getById('l1')).attributes).toEqual({ brand: 'Kiatu Bora', model: 'Flex 2' })
    })
  })

  describe('the category tree and a shop\'s recent categories', () => {
    it('carries the subcategory count on each node', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [{ id: 'fashion', subcategory_count: 8, children: [{ id: 'shoes', subcategory_count: 8, children: [] }] }] })
      const tree = await listingsModule.getCategoryTree()
      expect(tree[0]!.subcategory_count).toBe(8)
      expect(tree[0]!.children[0]!.subcategory_count).toBe(8)
    })
  })

  describe('audience tabs', () => {
    it('sends the tab with the feed and reads the counts', async () => {
      const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { all: 6, women: 2, men: 2, kids: 2, home: 1, bales: 1 } })
      await listingsModule.getFeed({ for: 'women', audience: ['unisex'] })
      expect(get).toHaveBeenCalledWith('/listings/feed', { for: 'women', audience: 'unisex' }, undefined)
      expect((await listingsModule.getAudienceCounts()).data.bales).toBe(1)
      expect(get).toHaveBeenLastCalledWith('/listings/audience-counts', undefined, undefined)
    })

    it('names every tab in English and Kiswahili', () => {
      expect(AUDIENCE_SEARCH_TABS).toEqual(['all', 'women', 'men', 'kids', 'home', 'bales'])
      for (const tab of AUDIENCE_SEARCH_TABS) expect(AUDIENCE_SEARCH_TAB_LABELS[tab].sw.length).toBeGreaterThan(0)
    })

    it('names every reply time bucket in English and Kiswahili', () => {
      for (const bucket of REPLY_TIME_BUCKETS) expect(REPLY_TIME_LABELS[bucket].en.length && REPLY_TIME_LABELS[bucket].sw.length).toBeGreaterThan(0)
    })
  })

  describe('update', () => {
    it('calls PUT /listings/:id', async () => {
      vi.spyOn(apiClient, 'put').mockResolvedValue({})
      const input = { title: 'Updated' }
      await listingsModule.update('123', input)
      expect(apiClient.put).toHaveBeenCalledWith('/listings/123', input, undefined)
    })
  })

  describe('variants', () => {
    const input = {
      options: [{ label: 'Colour', attribute_id: 'colour', values: [{ label: 'Black', value_id: 'colour:black' }, { label: 'Red' }] }],
      variants: [{ values: ['Black'], price: 500, stock_quantity: 3 }, { values: ['Red'], price: 550, stock_quantity: 0, status: 'not_offered' as const }],
    }

    it('sets options and variants with PUT /listings/:id/variants', async () => {
      const view = { options: [], variants: [], price_range: { min: 500, max: 500 } }
      vi.spyOn(apiClient, 'put').mockResolvedValue(view)
      await expect(listingsModule.setVariants('l 1', input)).resolves.toEqual(view)
      expect(apiClient.put).toHaveBeenCalledWith('/listings/l%201/variants', input, undefined)
    })

    it('changes several variants with PATCH /listings/:id/variants', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ options: [], variants: [], price_range: null })
      const changes = { variants: [{ id: 'v1', stock_quantity: 4 }, { id: 'v2', price: 600, sku: null }] }
      await listingsModule.updateVariants('l1', changes)
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/l1/variants', changes, undefined)
    })

    it('uploads a value photo as multipart', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ value_id: 'v1', image_url: 'https://cdn.example/x.webp' })
      const file = new Blob(['x'], { type: 'image/jpeg' })
      await listingsModule.uploadOptionValuePhoto('l1', 'val 1', file)
      const [path, body] = vi.mocked(apiClient.post).mock.calls[0]!
      expect(path).toBe('/listings/l1/option-values/val%201/photo')
      expect(body).toBeInstanceOf(FormData)
      expect((body as FormData).get('file')).toBeInstanceOf(Blob)
    })

    it('duplicates a listing as a draft', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'copy', status: 'draft' })
      await expect(listingsModule.duplicate('l1')).resolves.toMatchObject({ status: 'draft' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/l1/duplicate', undefined, undefined)
    })

    it('passes refusals through, and tells a use_variants refusal apart', async () => {
      const refusal = new APIError(400, { error: 'invalid_variants', message: 'Two variants have the same values.' })
      vi.spyOn(apiClient, 'put').mockRejectedValue(refusal)
      await expect(listingsModule.setVariants('l1', input)).rejects.toBe(refusal)
      expect(mustUseVariants(new APIError(409, { error: 'use_variants', message: 'Set its price and stock per variant.' }))).toBe(true)
      expect(mustUseVariants(refusal)).toBe(false)
      expect(mustUseVariants(new Error('use_variants'))).toBe(false)
    })
  })

  describe('getSizeGuide', () => {
    it('calls GET /listings/size-guide, with the audience when given', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ unit: 'cm', measurements: [], conversions: [] })
      await listingsModule.getSizeGuide({ audience: 'men' })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/size-guide', { audience: 'men' }, undefined)
      await listingsModule.getSizeGuide()
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/size-guide', undefined, undefined)
    })
  })

  describe('getStatuses', () => {
    it('calls GET /v1/public/listings/status with the ids joined by commas', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [{ id: 'a', state: 'sold' }] })
      const ids = ['0'.repeat(32), 'f'.repeat(32)]
      expect(await listingsModule.getStatuses(ids)).toEqual({ data: [{ id: 'a', state: 'sold' }] })
      expect(apiClient.get).toHaveBeenCalledWith('/v1/public/listings/status', { ids: `${ids[0]},${ids[1]}` }, undefined)
      expect(ListingsModule.STATUS_MAX_IDS).toBe(50)
    })
  })

  describe('brands and the New page filters', () => {
    it('reads the brands index, with the market and letter when given', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], letters: [], total: 0 })
      await listingsModule.getBrands({ market: 'KE', letter: 'N' })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/brands', { market: 'KE', letter: 'N' }, undefined)
      await listingsModule.getBrands()
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/brands', undefined, undefined)
    })

    it('reads the pieces of a brand as the feed with the brand filter, keeping the other filters', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], total: 0, page: 1, page_size: 20, has_more: false })
      await listingsModule.getByBrand('nike', { market: 'KE', sort: 'newest', page: 2 })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/feed', { market: 'KE', sort: 'newest', page: 2, attributes: 'brand:nike' }, undefined)
      await listingsModule.getByBrand('nike')
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/feed', { attributes: 'brand:nike' }, undefined)
    })

    it('sends sizes joined by commas, and since and until as they are', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], total: 0, page: 1, page_size: 20, has_more: false })
      await listingsModule.getFeed({ size: ['S', 'M'], since: '2026-12-20', until: '2026-12-21', sort: 'newest' })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/feed', { size: 'S,M', since: '2026-12-20', until: '2026-12-21', sort: 'newest' }, undefined)
      await listingsModule.getFeed({ size: 'L' })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/feed', { size: 'L' }, undefined)
      await listingsModule.getFeed({ size: [] })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/feed', {}, undefined)
    })
  })

  describe('getSizeChartTemplate', () => {
    it('reads the template for a size system', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ system_id: 'eu-shoes', unit: 'cm', columns: ['Foot length'], rows: [] })
      await listingsModule.getSizeChartTemplate('eu-shoes')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/size-charts/eu-shoes/template', undefined, undefined)
    })

    it('passes a missing template through', async () => {
      const missing = new APIError(404, { error: 'not_found', message: 'There is no template for that size system.' })
      vi.spyOn(apiClient, 'get').mockRejectedValue(missing)
      await expect(listingsModule.getSizeChartTemplate('one-size')).rejects.toBe(missing)
    })
  })

  describe('updateStatus', () => {
    it('calls PATCH /listings/:id/status', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({})
      await listingsModule.updateStatus('123', 'sold')
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/123/status', { status: 'sold' }, undefined)
    })
  })

  describe('delete', () => {
    it('calls DELETE /listings/:id', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      await listingsModule.delete('123')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/123', undefined, undefined)
    })
  })

  describe('getSellerStorefront', () => {
    it('calls GET /listings/seller/:sellerId', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({})
      const params = { page: 2 }
      await listingsModule.getSellerStorefront('seller1', params)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/seller/seller1', params, undefined)
    })
  })

  describe('getCategories', () => {
    it('calls GET /listings/categories', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue([])
      await listingsModule.getCategories()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/categories', undefined, undefined)
    })
  })

  describe('getCities', () => {
    it('calls GET /listings/cities', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue([])
      await listingsModule.getCities()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/cities', undefined, undefined)
    })
  })

  describe('getTrending', () => {
    it('calls GET /listings/trending without category', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await listingsModule.getTrending()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/trending', undefined, undefined)
    })

    it('calls GET /listings/trending with category_id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await listingsModule.getTrending('cat_shoes')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/trending', { category_id: 'cat_shoes' }, undefined)
    })
  })

  describe('getTopStores', () => {
    it('calls GET /listings/top-stores', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await listingsModule.getTopStores()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/top-stores', undefined, undefined)
    })
  })

  describe('getForYou', () => {
    it('calls GET /listings/for-you', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await listingsModule.getForYou()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/for-you', undefined, undefined)
    })
  })

  describe('presignImage', () => {
    it('calls POST /listings/:id/images/presign', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({})
      await listingsModule.presignImage('123', 2)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/123/images/presign', { index: 2 }, undefined)
    })
  })

  describe('removeImage and reorderImages', () => {
    it('removes a photo with DELETE /listings/:id/images/:imageId', async () => {
      const answer = { ok: true, images: [{ id: 'i2', position: 0, url: 'https://cdn.test/1.webp' }] }
      vi.spyOn(apiClient, 'delete').mockResolvedValue(answer)
      await expect(listingsModule.removeImage('l 1', 'i/1')).resolves.toBe(answer)
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/l%201/images/i%2F1', undefined, undefined)
    })

    it('puts the photos in order with PUT /listings/:id/images/order', async () => {
      vi.spyOn(apiClient, 'put').mockResolvedValue({ ok: true, images: [] })
      await listingsModule.reorderImages('l1', ['b', 'a'])
      expect(apiClient.put).toHaveBeenCalledWith('/listings/l1/images/order', { image_ids: ['b', 'a'] }, undefined)
    })
  })

  describe('getSoldPrices', () => {
    it('calls GET /listings/sold-prices with the category, condition and period', async () => {
      const answer = { category_id: 'jackets', condition: 'good', market_code: 'KE', currency_code: 'KES', period_days: 30, sample_size: 0, low: null, median: null, high: null }
      vi.spyOn(apiClient, 'get').mockResolvedValue(answer)
      await expect(listingsModule.getSoldPrices({ category_id: 'jackets', condition: 'good', days: 30 })).resolves.toBe(answer)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/sold-prices', { category_id: 'jackets', condition: 'good', days: 30 }, undefined)
    })
  })

  describe('uploadImage', () => {
    it('calls POST /listings/:id/images/upload with FormData', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ r2_key: 'key', image_id: 'img_1', url: 'https://cdn.mitumba.stanl.ink/key' })
      const file = new Blob(['test'], { type: 'image/png' })
      const result = await listingsModule.uploadImage('123', file, 0)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/123/images/upload', expect.any(FormData), undefined)
      expect(result).toEqual({ r2_key: 'key', image_id: 'img_1', url: 'https://cdn.mitumba.stanl.ink/key' })
    })
  })

  describe('feed', () => {
    it('calls GET /listings with params', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], page: 1 })
      await listingsModule.feed({ city: 'nairobi', page: 2 })
      expect(apiClient.get).toHaveBeenCalledWith('/listings', { city: 'nairobi', page: 2 }, undefined)
    })
  })

  describe('get', () => {
    it('calls GET /listings/:id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({})
      await listingsModule.get('lst_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/lst_1', undefined, undefined)
    })
  })

  describe('search', () => {
    it('calls GET /search with params', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], total: 0 })
      await listingsModule.search({ q: 'jacket', min_price: 500 })
      expect(apiClient.get).toHaveBeenCalledWith('/search', { q: 'jacket', min_price: 500 }, undefined)
    })
  })

  describe('getSimilar', () => {
    it('calls GET /listings/:id/similar without mode', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await listingsModule.getSimilar('lst_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/lst_1/similar', undefined, undefined)
    })

    it('calls GET /listings/:id/similar with mode', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await listingsModule.getSimilar('lst_1', 'store')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/lst_1/similar', { mode: 'store' }, undefined)
    })
  })
})

describe('ListingsModule drafts and publishing', () => {
  let apiClient: APIClient
  let listings: ListingsModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    listings = new ListingsModule(apiClient)
  })

  it('saves a draft without a price, with stock and package size', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'l1', status: 'draft' })
    const draft = { store_id: 's1', status: 'draft' as const, title: 'J', category_id: 'outerwear', city_id: 'nbi', condition: 'good' as const, stock_quantity: 2, package_size: 'small' as const }
    expect(await listings.create(draft)).toEqual({ id: 'l1', status: 'draft' })
    expect(apiClient.post).toHaveBeenCalledWith('/listings', draft, undefined)
  })

  it('edits stock and package size, and publishes a draft', async () => {
    vi.spyOn(apiClient, 'put').mockResolvedValue({})
    vi.spyOn(apiClient, 'patch').mockResolvedValue({ ok: true, status: 'active' })
    await listings.update('l1', { stock_quantity: 3, package_size: 'large', price: 0 })
    expect(apiClient.put).toHaveBeenCalledWith('/listings/l1', { stock_quantity: 3, package_size: 'large', price: 0 }, undefined)
    expect(await listings.updateStatus('l1', 'active')).toEqual({ ok: true, status: 'active' })
  })

  it('tells a draft that is not ready apart from other refusals', async () => {
    const notReady = new APIError(422, { error: 'not_ready', message: 'Add at least one photo first.' })
    vi.spyOn(apiClient, 'patch').mockRejectedValue(notReady)
    await expect(listings.updateStatus('l1', 'active')).rejects.toMatchObject({ code: 'not_ready', message: 'Add at least one photo first.' })
    expect(notReadyToPublish(notReady)).toBe(true)
    expect(notReadyToPublish(new APIError(400, { error: 'invalid_transition' }))).toBe(false)
    expect(notReadyToPublish(new Error('not_ready'))).toBe(false)
  })
})

describe('recently viewed', () => {
  it('records, reads and clears on the listings routes', async () => {
    const api = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const module = new ListingsModule(api)
    const post = vi.spyOn(api, 'post').mockResolvedValue({ ok: true, stored: true, mode: 'server' })
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: [], mode: 'device', retention_days: 7 })
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ ok: true })
    expect(await module.recordView('a/b')).toEqual({ ok: true, stored: true, mode: 'server' })
    expect(await module.getRecentlyViewed()).toEqual({ data: [], mode: 'device', retention_days: 7 })
    await module.clearRecentlyViewed()
    expect(post).toHaveBeenCalledWith('/listings/recently-viewed/a%2Fb', undefined, undefined)
    expect(get).toHaveBeenCalledWith('/listings/recently-viewed', undefined, undefined)
    expect(del).toHaveBeenCalledWith('/listings/recently-viewed', undefined, undefined)
  })
})

describe('deals', () => {
  it('reads the deals feed with its filters', async () => {
    const api = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const module = new ListingsModule(api)
    const page = { data: [], total: 0, page: 1, page_size: 24, has_more: false, window_days: 14 }
    const get = vi.spyOn(api, 'get').mockResolvedValue(page)
    expect(await module.getDeals()).toEqual(page)
    await module.getDeals({ market: 'XX', category_id: 'sneakers', min_drop: 10, page: 2 })
    expect(get).toHaveBeenNthCalledWith(1, '/listings/deals', undefined, undefined)
    expect(get).toHaveBeenNthCalledWith(2, '/listings/deals', { market: 'XX', category_id: 'sneakers', min_drop: 10, page: 2 }, undefined)
  })
})

