import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient } from '../client'
import { StoresModule } from './stores'
import { MitumbaClient, type SavedReply, type SavedReplyInput, type SavedReplyPlaceholder } from '../index'

const reply: SavedReply = {
  id: 'r1', title: 'Greeting', text: 'Hi {first name}', position: 0, use_count: 0,
  created_at: '2026-12-31T06:00:00.000Z', updated_at: '2026-12-31T06:00:00.000Z',
}

describe('sdk.stores.savedReplies', () => {
  let client: APIClient
  let stores: StoresModule

  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    stores = new StoresModule(client)
  })

  it('is on the SDK as stores.savedReplies', () => {
    const sdk = new MitumbaClient({ baseUrl: 'https://api.mitumba.test' })
    expect(typeof sdk.stores.savedReplies.list).toBe('function')
  })

  it('list calls GET /listings/stores/:storeId/saved-replies', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: [reply] })
    await expect(stores.savedReplies.list('s 1')).resolves.toEqual({ data: [reply] })
    expect(client.get).toHaveBeenCalledWith('/listings/stores/s%201/saved-replies', undefined, undefined)
  })

  it('create calls POST with the title and text', async () => {
    vi.spyOn(client, 'post').mockResolvedValue(reply)
    const input: SavedReplyInput = { title: 'Greeting', text: 'Hi {first name}' }
    await stores.savedReplies.create('s1', input)
    expect(client.post).toHaveBeenCalledWith('/listings/stores/s1/saved-replies', input, undefined)
  })

  it('update calls PATCH with only what changes', async () => {
    vi.spyOn(client, 'patch').mockResolvedValue(reply)
    await stores.savedReplies.update('s1', 'r1', { title: 'Hello' })
    expect(client.patch).toHaveBeenCalledWith('/listings/stores/s1/saved-replies/r1', { title: 'Hello' }, undefined)
  })

  it('remove calls DELETE and resolves with nothing', async () => {
    vi.spyOn(client, 'delete').mockResolvedValue(undefined)
    await expect(stores.savedReplies.remove('s1', 'r1')).resolves.toBeUndefined()
    expect(client.delete).toHaveBeenCalledWith('/listings/stores/s1/saved-replies/r1', undefined, undefined)
  })

  it('reorder calls PUT .../order with the ids', async () => {
    vi.spyOn(client, 'put').mockResolvedValue({ data: [reply] })
    await stores.savedReplies.reorder('s1', ['r2', 'r1'])
    expect(client.put).toHaveBeenCalledWith('/listings/stores/s1/saved-replies/order', { replyIds: ['r2', 'r1'] }, undefined)
  })

  it('recordUse calls POST .../uses', async () => {
    vi.spyOn(client, 'post').mockResolvedValue(undefined)
    await expect(stores.savedReplies.recordUse('s1', 'r1')).resolves.toBeUndefined()
    expect(client.post).toHaveBeenCalledWith('/listings/stores/s1/saved-replies/r1/uses', undefined, undefined)
  })

  it('passes request options through', async () => {
    const signal = new AbortController().signal
    vi.spyOn(client, 'get').mockResolvedValue({ data: [] })
    await stores.savedReplies.list('s1', { signal })
    expect(client.get).toHaveBeenCalledWith('/listings/stores/s1/saved-replies', undefined, { signal })
  })

  it('exports the placeholder type', () => {
    const tokens: SavedReplyPlaceholder[] = ['{first name}', '{store link}', '{piece}', '{order number}']
    expect(tokens).toHaveLength(4)
  })
})
