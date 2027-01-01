import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient } from '../client'
import { VaziModule } from './vazi'
import type { VAZIHotspot, VAZIOutfitDetailItem } from '../types/vazi'

describe('VaziModule', () => {
  let apiClient: APIClient
  let vaziModule: VaziModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    vaziModule = new VaziModule(apiClient)
  })

  describe('getFeed', () => {
    it('calls GET /vazi/feed with params', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ outfits: [], total: 0, limit: 20, offset: 0 })
      const params = { limit: 10, offset: 20 }
      
      await vaziModule.getFeed(params)
      
      expect(apiClient.get).toHaveBeenCalledWith('/vazi/feed', params, undefined)
    })

    it('calls GET /vazi/feed without params', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ outfits: [], total: 0, limit: 20, offset: 0 })
      
      await vaziModule.getFeed()
      
      expect(apiClient.get).toHaveBeenCalledWith('/vazi/feed', undefined, undefined)
    })
  })

  describe('getCompleteLook', () => {
    it('calls GET /vazi/complete/:listing_id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ outfits: [] })
      
      await vaziModule.getCompleteLook('lst_123')
      
      expect(apiClient.get).toHaveBeenCalledWith('/vazi/complete/lst_123', undefined, undefined)
    })
  })

  describe('getOutfit', () => {
    it('calls GET /vazi/outfits/:id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ id: 'outfit_1', name: 'Test', items: [] })
      await vaziModule.getOutfit('outfit_1')
      expect(apiClient.get).toHaveBeenCalledWith('/vazi/outfits/outfit_1', undefined, undefined)
    })

    it('types the matched colour on outfit detail items', async () => {
      const item: VAZIOutfitDetailItem = {
        id: 'lst_1', title: 'Jeans', price: 1500, condition: 'good', size: null, store_name: null, store_slug: null,
        image_url: 'https://cdn.test/jeans-navy.jpg', matched_colour: '#1f2a44', matched_colour_name: 'Navy',
      }
      vi.spyOn(apiClient, 'get').mockResolvedValue({ id: 'outfit_1', name: 'Test', total_price: 1500, webm_url: null, store_name: null, store_slug: null, items: [item] })
      const outfit = await vaziModule.getOutfit('outfit_1')
      expect(outfit.items[0]?.matched_colour_name).toBe('Navy')
    })

    it('types the hotspot of an item, null when unknown', async () => {
      const spot: VAZIHotspot = { x: 42.5, y: 18 }
      const items: VAZIOutfitDetailItem[] = [
        { id: 'lst_1', title: 'Top', price: 1000, condition: 'good', size: null, store_name: null, store_slug: null, image_url: null, hotspot: spot },
        { id: 'lst_2', title: 'Jeans', price: 1500, condition: 'good', size: null, store_name: null, store_slug: null, image_url: null, hotspot: null },
      ]
      vi.spyOn(apiClient, 'get').mockResolvedValue({ id: 'outfit_1', name: 'Test', total_price: 2500, webm_url: null, store_name: null, store_slug: null, items })
      const outfit = await vaziModule.getOutfit('outfit_1')
      expect(outfit.items.map((i) => i.hotspot)).toEqual([spot, null])
    })
  })
})
