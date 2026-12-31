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
})
