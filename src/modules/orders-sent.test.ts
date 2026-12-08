import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import { OrdersModule } from './orders'

describe('OrdersModule.recordSent', () => {
  let client: APIClient
  let orders: OrdersModule
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    orders = new OrdersModule(client)
  })

  it('records a note with PUT /orders/:id/items/:itemId/sent', async () => {
    vi.spyOn(client, 'put').mockResolvedValue({ item_id: 'i 1', sent_note: 'Red one' })
    await expect(orders.recordSent('o1', 'i 1', 'Red one')).resolves.toEqual({ item_id: 'i 1', sent_note: 'Red one' })
    expect(client.put).toHaveBeenCalledWith('/orders/o1/items/i%201/sent', { note: 'Red one' }, undefined)
  })

  it('clears the note with null', async () => {
    vi.spyOn(client, 'put').mockResolvedValue({ item_id: 'i1', sent_note: null })
    await orders.recordSent('o1', 'i1', null)
    expect(client.put).toHaveBeenCalledWith('/orders/o1/items/i1/sent', { note: null }, undefined)
  })
})
