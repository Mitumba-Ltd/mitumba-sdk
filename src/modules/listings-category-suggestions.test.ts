import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import { ListingsModule } from './listings'

describe('ListingsModule category suggestions', () => {
  let client: APIClient
  let listings: ListingsModule
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    listings = new ListingsModule(client)
  })

  it('suggests a category with POST /listings/category-suggestions', async () => {
    const suggestion = { id: 's1', status: 'pending' }
    vi.spyOn(client, 'post').mockResolvedValue(suggestion)
    const input = { store_id: 'st1', name: 'Clogs', parent_id: 'shoes', note: null }
    await expect(listings.suggestCategory(input)).resolves.toEqual(suggestion)
    expect(client.post).toHaveBeenCalledWith('/listings/category-suggestions', input, undefined)
  })

  it("lists a shop's suggestions and returns the array", async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: [{ id: 's1' }] })
    await expect(listings.categorySuggestions('st1')).resolves.toEqual([{ id: 's1' }])
    expect(client.get).toHaveBeenCalledWith('/listings/category-suggestions', { store_id: 'st1' }, undefined)
  })
})
