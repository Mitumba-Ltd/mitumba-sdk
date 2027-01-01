import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient } from '../client'
import { LogisticsModule } from './logistics'

describe('LogisticsModule', () => {
  let apiClient: APIClient
  let logistics: LogisticsModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    logistics = new LogisticsModule(apiClient)
  })

  it('lists the pickup points of a city with the market uppercased', async () => {
    const answer = { data: [], total: 0, market: 'KE', city_id: 'c1' }
    vi.spyOn(apiClient, 'get').mockResolvedValue(answer)
    await expect(logistics.listPickupPoints({ market: ' ke ', city: 'c1' })).resolves.toBe(answer)
    expect(apiClient.get).toHaveBeenCalledWith('/logistics/pickup-points', { market: 'KE', city: 'c1' }, undefined)
  })

  it('sends the area only when both lat and lng are given, and the limit', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], total: 0, market: 'KE', city_id: 'c1' })
    await logistics.listPickupPoints({ market: 'KE', city: 'c1', lat: -1.28, lng: 36.82, limit: 5 })
    expect(apiClient.get).toHaveBeenLastCalledWith('/logistics/pickup-points', { market: 'KE', city: 'c1', lat: -1.28, lng: 36.82, limit: 5 }, undefined)
    await logistics.listPickupPoints({ market: 'KE', city: 'c1', lat: -1.28 })
    expect(apiClient.get).toHaveBeenLastCalledWith('/logistics/pickup-points', { market: 'KE', city: 'c1' }, undefined)
  })

  it('prices shop baskets, and a cross-border basket on its lane', async () => {
    const answer = { version: 1 as const, market_code: 'KE', cross_border: true as const, baskets: [{ store_id: 's1', status: 'unavailable' as const, reason: 'no_carrier_for_lane' as const, options: [] }] }
    vi.spyOn(apiClient, 'post').mockResolvedValue(answer)
    const input = { market_code: 'KE', destination: { type: 'address' as const, address_id: 'a1' }, baskets: [{ store_id: 's1', items: [{ listing_id: 'l1', quantity: 1 }] }], cross_border: true as const }
    await expect(logistics.quoteBaskets(input)).resolves.toBe(answer)
    expect(apiClient.post).toHaveBeenCalledWith('/logistics/basket-quotes', input, undefined)
  })
})
