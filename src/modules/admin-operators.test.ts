import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import { AdminModule } from './admin'

describe('AdminModule operators', () => {
  let client: APIClient
  let admin: AdminModule
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    admin = new AdminModule(client)
    for (const verb of ['get', 'post', 'put', 'delete'] as const) vi.spyOn(client, verb).mockResolvedValue({ data: [{ id: 'x' }], ok: true })
  })

  it('lists and decides category suggestions', async () => {
    await expect(admin.listCategorySuggestions()).resolves.toEqual([{ id: 'x' }])
    expect(client.get).toHaveBeenLastCalledWith('/admin/category-suggestions', undefined, undefined)
    await admin.listCategorySuggestions('decided')
    expect(client.get).toHaveBeenLastCalledWith('/admin/category-suggestions', { status: 'decided' }, undefined)
    const added = { outcome: 'added', category: { parent_id: 'shoes', name: 'Clogs' }, note: 'Done' } as const
    await admin.decideCategorySuggestion('s 1', added)
    expect(client.post).toHaveBeenLastCalledWith('/admin/category-suggestions/s%201/decide', added, undefined)
    await admin.decideCategorySuggestion('s1', { outcome: 'declined' })
    expect(client.post).toHaveBeenLastCalledWith('/admin/category-suggestions/s1/decide', { outcome: 'declined' }, undefined)
  })

  it('reads a moderation listing and removes an option photo', async () => {
    await admin.getModerationListing('l 1')
    expect(client.get).toHaveBeenLastCalledWith('/admin/listings/l%201', undefined, undefined)
    await expect(admin.removeOptionValuePhoto('l1', 'v/1', 'Not the item')).resolves.toEqual({ data: [{ id: 'x' }], ok: true })
    expect(client.post).toHaveBeenLastCalledWith('/admin/listings/l1/option-values/v%2F1/remove-photo', { reason: 'Not the item' }, undefined)
  })

  it('manages search synonyms', async () => {
    await expect(admin.listSearchSynonyms()).resolves.toEqual([{ id: 'x' }])
    expect(client.get).toHaveBeenLastCalledWith('/admin/search/synonyms', undefined, undefined)
    await admin.saveSearchSynonym({ term: 'viatu', canonical: 'shoes' })
    expect(client.post).toHaveBeenLastCalledWith('/admin/search/synonyms', { term: 'viatu', canonical: 'shoes' }, undefined)
    await admin.deleteSearchSynonym('two words')
    expect(client.delete).toHaveBeenLastCalledWith('/admin/search/synonyms/two%20words', undefined, undefined)
  })

  it('reads and saves ranking and reads the report', async () => {
    await admin.getSearchRanking()
    expect(client.get).toHaveBeenLastCalledWith('/admin/search/ranking', undefined, undefined)
    const weights = { relevance: 5, trust: 3, freshness: 2, stock: 1, photos: 1, conversion: 2 }
    await admin.saveSearchRanking(weights)
    expect(client.put).toHaveBeenLastCalledWith('/admin/search/ranking', weights, undefined)
    await admin.getSearchReport()
    expect(client.get).toHaveBeenLastCalledWith('/admin/search/report', undefined, undefined)
    await admin.getSearchReport(30)
    expect(client.get).toHaveBeenLastCalledWith('/admin/search/report', { days: 30 }, undefined)
  })
})
