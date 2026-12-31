import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { WholesaleModule } from './wholesale'

const wrap = (data: unknown) => ({ api_version: 2, data })

describe('WholesaleModule request threads', () => {
  let client: APIClient
  let wholesale: WholesaleModule

  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    wholesale = new WholesaleModule(client)
  })

  it('lists the buyer\'s threads, dropping the params that were not given', async () => {
    const page = { items: [], next_cursor: null, has_more: false, unread_total: 0, counts: { all: 0, unread: 0, quotes: 0 } }
    vi.spyOn(client, 'get').mockResolvedValue(wrap(page))
    await expect(wholesale.listRequestThreads({ filter: 'unread', request_id: 'req1', limit: 20 })).resolves.toEqual(page)
    expect(client.get).toHaveBeenCalledWith('/notify/v2/inboxes/buyer/quote-threads', { filter: 'unread', request_id: 'req1', limit: 20 }, undefined)
    await wholesale.listRequestThreads()
    expect(client.get).toHaveBeenLastCalledWith('/notify/v2/inboxes/buyer/quote-threads', undefined, undefined)
  })

  it('reads a store\'s own threads through its id', async () => {
    vi.spyOn(client, 'get').mockResolvedValue(wrap({ items: [], next_cursor: null, has_more: false, unread_total: 0, counts: { all: 0, unread: 0, quotes: 0 } }))
    await wholesale.listRequestThreads({ wholesale_store_id: 'ws 1', q: 'tops' })
    expect(client.get).toHaveBeenCalledWith('/notify/v2/inboxes/wholesale/ws%201/quote-threads', { q: 'tops' }, undefined)
  })

  it('gets one thread for either side', async () => {
    vi.spyOn(client, 'get').mockResolvedValue(wrap({ thread: { id: 't1' } }))
    await expect(wholesale.getRequestThread('t1')).resolves.toEqual({ id: 't1' })
    expect(client.get).toHaveBeenCalledWith('/notify/v2/inboxes/buyer/quote-threads/t1', undefined, undefined)
    await wholesale.getRequestThread('t/1', { wholesale_store_id: 'ws1' })
    expect(client.get).toHaveBeenLastCalledWith('/notify/v2/inboxes/wholesale/ws1/quote-threads/t%2F1', undefined, undefined)
  })

  it('lists a thread\'s lines with the paging cursors', async () => {
    const page = { items: [{ id: 'm1' }], older_cursor: null, newer_cursor: 'n', has_older: false, has_newer: false }
    vi.spyOn(client, 'get').mockResolvedValue(wrap(page))
    await expect(wholesale.listRequestMessages('t1', { limit: 30, before: 'b' })).resolves.toEqual(page)
    expect(client.get).toHaveBeenCalledWith('/notify/v2/inboxes/buyer/quote-threads/t1/messages', { limit: 30, before: 'b' }, undefined)
  })

  it('sends a message with the idempotency key, a bale to ask about, and the store when it is the store writing', async () => {
    const sent = { message: { id: 'm1' }, deduplicated: false, policy: { body_modified: false, notices: [] } }
    vi.spyOn(client, 'post').mockResolvedValue(wrap(sent))
    await expect(wholesale.sendRequestMessage('t1', { body: 'Still in stock?', bale_id: 'b1' }, 'key-1')).resolves.toEqual(sent)
    expect(client.post).toHaveBeenCalledWith('/notify/v2/inboxes/buyer/quote-threads/t1/messages', { body: 'Still in stock?', bale_id: 'b1' }, { headers: { 'Idempotency-Key': 'key-1' } })
    await wholesale.sendRequestMessage('t1', { body: 'Yes', wholesale_store_id: 'ws1' }, 'key-2', { signal: undefined })
    expect(client.post).toHaveBeenLastCalledWith('/notify/v2/inboxes/wholesale/ws1/quote-threads/t1/messages', { body: 'Yes' }, { signal: undefined, headers: { 'Idempotency-Key': 'key-2' } })
  })

  it('refuses a send without an idempotency key before it reaches the network', async () => {
    const post = vi.spyOn(client, 'post')
    await expect(wholesale.sendRequestMessage('t1', { body: 'x' }, ' ')).rejects.toThrow(TypeError)
    expect(post).not.toHaveBeenCalled()
  })

  it('moves the read cursor', async () => {
    const cursor = { thread_id: 't1', last_read_item_id: 'm2', last_read_sequence: 2, changed: true, updated_at: 'now' }
    vi.spyOn(client, 'put').mockResolvedValue(wrap(cursor))
    await expect(wholesale.markRequestThreadRead('t1', 'm2')).resolves.toEqual(cursor)
    expect(client.put).toHaveBeenCalledWith('/notify/v2/inboxes/buyer/quote-threads/t1/read-cursor', { timeline_item_id: 'm2' }, undefined)
    await wholesale.markRequestThreadRead('t1', 'm2', { wholesale_store_id: 'ws1' })
    expect(client.put).toHaveBeenLastCalledWith('/notify/v2/inboxes/wholesale/ws1/quote-threads/t1/read-cursor', { timeline_item_id: 'm2' }, undefined)
  })

  it('refuses an answer that is not a messaging v2 answer of the expected shape', async () => {
    for (const bad of [null, {}, { api_version: 1, data: {} }, { api_version: 2, data: null }, { api_version: 2, data: { items: 'no' } }]) {
      vi.spyOn(client, 'get').mockResolvedValue(bad)
      await expect(wholesale.listRequestThreads()).rejects.toBeInstanceOf(APIError)
    }
    vi.spyOn(client, 'get').mockResolvedValue(wrap({ thread: {} }))
    await expect(wholesale.getRequestThread('t1')).rejects.toMatchObject({ status: 502, code: 'invalid_response' })
  })
})
