import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient } from '../client'
import { SearchModule, understoodChips } from './search'

describe('SearchModule', () => {
  let apiClient: APIClient
  let searchModule: SearchModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    searchModule = new SearchModule(apiClient)
  })

  describe('query', () => {
    it('calls GET /search with query params', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      const params = { q: 'shoes', min_price: 100, sort: 'relevance' as const }
      
      await searchModule.query(params)
      
      expect(apiClient.get).toHaveBeenCalledWith('/search', params, undefined)
    })
  })

  describe('understood search', () => {
    it('sends removed chips and exact as parameters', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await searchModule.query({ q: 'black sneakers', ignore: ['colour:black', 'price'], exact: true, size: '42', attributes: { brand: 'nike' } })
      expect(apiClient.get).toHaveBeenCalledWith('/search', { q: 'black sneakers', size: '42', attributes: 'brand:nike', ignore: 'colour:black,price', exact: 1 }, undefined)
    })

    it('leaves empty chips and false exact out', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await searchModule.query({ category_id: 'sneakers', ignore: [], exact: false })
      expect(apiClient.get).toHaveBeenCalledWith('/search', { category_id: 'sneakers' }, undefined)
    })

    it('returns the category strip of bales as the worker sent it', async () => {
      const strip = { category_id: 'jeans', placement: 'search_category', bales: [{ id: 'b1', title: 'Men jeans', category_id: 'bale-men-jeans', price_minor: 18000, moq: 1, weight_kg: 45, price_per_kg: 400, image_url: null, store: { name: 'Otieno', verified: true } }] }
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], wholesale: null, wholesale_strip: strip })
      const response = await searchModule.query({ q: 'jeans' })
      expect(response.wholesale_strip?.bales[0]?.store.verified).toBe(true)
      expect(response.wholesale_strip?.placement).toBe('search_category')
    })

    it('suggests with the buyer market for shops, or without one', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ items: [{ kind: 'shop', label: 'Kicks', slug: 'kicks', query: 'kic', city: 'Town', listing_count: 7, logo_url: null }] })
      const items = await searchModule.suggest({ q: 'kic', market: 'XX' })
      expect(items[0]?.listing_count).toBe(7)
      expect(apiClient.get).toHaveBeenLastCalledWith('/search/autocomplete', { q: 'kic', market: 'XX' }, undefined)
      await searchModule.suggest('kic')
      expect(apiClient.get).toHaveBeenLastCalledWith('/search/autocomplete', { q: 'kic' }, undefined)
      await searchModule.suggest({ q: 'kic' })
      expect(apiClient.get).toHaveBeenLastCalledWith('/search/autocomplete', { q: 'kic' }, undefined)
    })

    it('lists collections: featured, or by category', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [{ slug: 'air-force-1' }] })
      await expect(searchModule.collections({ featured: true })).resolves.toEqual([{ slug: 'air-force-1' }])
      expect(apiClient.get).toHaveBeenLastCalledWith('/search/collections', { featured: 1 }, undefined)
      await searchModule.collections({ category: 'sneakers', featured: true })
      expect(apiClient.get).toHaveBeenLastCalledWith('/search/collections', { category: 'sneakers' }, undefined)
      await searchModule.collections()
      expect(apiClient.get).toHaveBeenLastCalledWith('/search/collections', undefined, undefined)
    })

    it('reads a collection page, with removed chips joined', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ collection: { slug: 'air force' }, data: [] })
      await searchModule.collection('air force', { ignore: ['model', 'price'], sort: 'price_asc', page: 2 })
      expect(apiClient.get).toHaveBeenLastCalledWith('/search/collections/air%20force', { sort: 'price_asc', page: 2, ignore: 'model,price' }, undefined)
      await searchModule.collection('brand-new', { ignore: [] })
      expect(apiClient.get).toHaveBeenLastCalledWith('/search/collections/brand-new', {}, undefined)
      await searchModule.collection('brand-new')
      expect(apiClient.get).toHaveBeenLastCalledWith('/search/collections/brand-new', {}, undefined)
    })

    it('suggests as the buyer types', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ suggestions: ['Nike'], items: [{ kind: 'brand', label: 'Nike', slug: 'nike', query: 'nike' }] })
      await expect(searchModule.suggest('nik')).resolves.toEqual([{ kind: 'brand', label: 'Nike', slug: 'nike', query: 'nike' }])
      expect(apiClient.get).toHaveBeenCalledWith('/search/autocomplete', { q: 'nik' }, undefined)
    })

    it('records a click and never throws', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('offline'))
      await expect(searchModule.click('s1', 'l1')).resolves.toBeUndefined()
      expect(apiClient.get).toHaveBeenCalledWith('/search/click', { search_id: 's1', listing_id: 'l1' }, undefined)
    })
  })

  describe('trending', () => {
    it('calls GET /search/trending without params', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ terms: [] })
      
      await searchModule.trending()
      
      expect(apiClient.get).toHaveBeenCalledWith('/search/trending', undefined, undefined)
    })

    it('calls GET /search/trending with city_id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ terms: [] })
      
      await searchModule.trending({ city_id: 'nbi' })
      
      expect(apiClient.get).toHaveBeenCalledWith('/search/trending', { city_id: 'nbi' }, undefined)
    })
  })

  describe('getHistory', () => {
    it('calls GET /search/history', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await searchModule.getHistory()
      expect(apiClient.get).toHaveBeenCalledWith('/search/history', undefined, undefined)
    })
  })

  describe('saveHistory', () => {
    it('calls POST /search/history', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ ok: true })
      const input = { query: 'denim jacket', result_count: 12, first_listing_id: 'lst_1' }
      await searchModule.saveHistory(input)
      expect(apiClient.post).toHaveBeenCalledWith('/search/history', input, undefined)
    })
  })
})

describe('understoodChips', () => {
  const none = { category: null, brand: null, model: null, colours: [], size: null, conditions: [], audience: null, min_price: null, max_price: null, words: [] }
  const value = (slug: string, label: string) => ({ id: slug, slug, label })
  it('names each part, a model instead of its brand', () => {
    expect(understoodChips({
      ...none, category: value('sneakers', 'Sneakers'), brand: value('nike', 'Nike'), model: value('af1', 'Air Force 1'),
      colours: [value('black', 'Black')], size: { value: '42', system: null }, audience: value('men', 'Men'), conditions: ['new'], min_price: 1000, max_price: 2000,
    })).toEqual([
      { part: 'category', label: 'Sneakers' }, { part: 'model', label: 'Air Force 1' }, { part: 'colour:black', label: 'Black' },
      { part: 'size', label: 'Size 42' }, { part: 'audience', label: 'Men' }, { part: 'condition', label: 'New' }, { part: 'price', label: '1,000 to 2,000' },
    ])
  })

  it.each([
    [{ ...none, brand: value('nike', 'Nike'), max_price: 500 }, [{ part: 'brand', label: 'Nike' }, { part: 'price', label: 'Under 500' }]],
    [{ ...none, min_price: 2500, conditions: ['like_new'] as const }, [{ part: 'condition', label: 'like new' }, { part: 'price', label: 'Over 2,500' }]],
    [{ ...none, conditions: ['like_new', 'good', 'fair'] as const }, [{ part: 'condition', label: 'Second-hand' }]],
    [{ ...none, conditions: ['good', 'new'] as const }, [{ part: 'condition', label: 'Any condition' }]],
    [none, []],
  ])('chips %#', (understanding, chips) => {
    expect(understoodChips({ ...understanding, conditions: [...understanding.conditions] })).toEqual(chips)
  })
})

describe('savedSearches', () => {
  it('lists, optionally by market', async () => {
    const apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const module = new SearchModule(apiClient)
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
    await module.savedSearches.list()
    await module.savedSearches.list({ market: 'XX' })
    expect(get).toHaveBeenNthCalledWith(1, '/search/saved', undefined, undefined)
    expect(get).toHaveBeenNthCalledWith(2, '/search/saved', { market: 'XX' }, undefined)
  })

  it('creates with attributes and audience sent as one value each', async () => {
    const apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const module = new SearchModule(apiClient)
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: {}, status: 'saved' })
    await module.savedSearches.create({ market: 'XX', query: 'nike', filters: { attributes: { brand: 'nike' }, audience: ['boys', 'girls'], max_price: 3000 } })
    expect(post).toHaveBeenCalledWith('/search/saved', { market: 'XX', query: 'nike', filters: { max_price: 3000, audience: 'boys,girls', attributes: 'brand:nike' } }, undefined)
    await module.savedSearches.create({ market: 'XX', query: 'dress', alert_on: false })
    expect(post).toHaveBeenLastCalledWith('/search/saved', { market: 'XX', query: 'dress', alert_on: false }, undefined)
  })

  it('updates and removes by id', async () => {
    const apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const module = new SearchModule(apiClient)
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: {} })
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
    await module.savedSearches.update('a/b', { seen: true })
    await module.savedSearches.remove('a/b')
    expect(patch).toHaveBeenCalledWith('/search/saved/a%2Fb', { seen: true }, undefined)
    expect(del).toHaveBeenCalledWith('/search/saved/a%2Fb', undefined, undefined)
  })
})
