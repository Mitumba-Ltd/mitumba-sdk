import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { WholesaleModule } from './wholesale'
import { MemoryTokenStore } from '../token-store'
import { BALE_BUYER_PROFILE_FROM_KES } from '../types'
import type { RestockFit } from '../types'

describe('WholesaleModule: where bales are found', () => {
  let apiClient: APIClient
  let wholesale: WholesaleModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    wholesale = new WholesaleModule(apiClient)
  })

  it('reads the placements', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ home_entry: true, nav_entry: true, search_bulk: true, search_category: true, home_intent: true, seller_restock: false })
    expect(await wholesale.placements()).toEqual({ home_entry: true, nav_entry: true, search_bulk: true, search_category: true, home_intent: true, seller_restock: false })
    expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/placements', undefined, undefined)
  })

  it('reads the Home strip for the caller', async () => {
    const strip = { show: true, reasons: ['seller'], bales: [] }
    vi.spyOn(apiClient, 'get').mockResolvedValue(strip)
    expect(await wholesale.forYou()).toEqual(strip)
    expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/for-you', undefined, undefined)
  })

  it('passes a signed-out read through as an APIError', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(new APIError(401, { error: 'unauthorized', message: 'Missing user context.' }))
    await expect(wholesale.forYou()).rejects.toMatchObject({ status: 401, code: 'unauthorized' })
  })

  it('reads and saves the business buyer profile', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ profile: null })
    expect(await wholesale.buyerProfile()).toEqual({ profile: null })
    expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/buyer-profile', undefined, undefined)
    vi.spyOn(apiClient, 'put').mockResolvedValue({ profile: { business_name: 'Njeri Fashions', county: 'Nakuru', sells_at: null, updated_at: 't' } })
    await wholesale.saveBuyerProfile({ business_name: 'Njeri Fashions', county: 'Nakuru' })
    expect(apiClient.put).toHaveBeenCalledWith('/listings/wholesale/buyer-profile', { business_name: 'Njeri Fashions', county: 'Nakuru' }, undefined)
  })

  it('passes a refused profile through as an APIError', async () => {
    vi.spyOn(apiClient, 'put').mockRejectedValue(new APIError(400, { error: 'invalid_input', message: 'business_name is required' }))
    await expect(wholesale.saveBuyerProfile({ business_name: '' })).rejects.toMatchObject({ status: 400, code: 'invalid_input' })
  })

  it('reads a shop\'s restock list', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ enabled: true, reason: 'new_shop', categories: [], data: [] })
    await wholesale.restock('shop 1')
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/shop%201/restock', undefined, undefined)
  })

  it('types the fit and place on each restock bale', async () => {
    const bale = { id: 'b1', fit: { category_id: 'sneakers', category_name: 'Sneakers', sold: 2, median_days: 2 }, place: 'Gikomba, Nairobi' }
    vi.spyOn(apiClient, 'get').mockResolvedValue({ enabled: true, reason: 'what_you_sell', categories: [], data: [bale] })
    const list = await wholesale.restock('shop')
    const fit: RestockFit | null | undefined = list.data[0]?.fit
    expect(fit?.median_days).toBe(2)
    expect(list.data[0]?.place).toBe('Gikomba, Nairobi')
  })

  it('passes a refused restock through as an APIError', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(new APIError(403, { error: 'store_forbidden', message: 'Not allowed.' }))
    await expect(wholesale.restock('shop')).rejects.toMatchObject({ status: 403 })
  })

  it('names the order size that needs a profile', () => {
    expect(BALE_BUYER_PROFILE_FROM_KES).toBe(100_000)
  })
})
