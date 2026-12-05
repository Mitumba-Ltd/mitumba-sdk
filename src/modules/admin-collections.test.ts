import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import { AdminModule } from './admin'

describe('AdminModule collections', () => {
  let client: APIClient
  let admin: AdminModule
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    admin = new AdminModule(client)
    for (const verb of ['get', 'post', 'patch', 'put'] as const) vi.spyOn(client, verb).mockResolvedValue({ data: [{ id: 'col-1' }], id: 'col-1' })
  })

  it('calls each console route', async () => {
    await expect(admin.listCollections()).resolves.toEqual([{ id: 'col-1' }])
    expect(client.get).toHaveBeenLastCalledWith('/admin/collections', undefined, undefined)
    const input = { name: 'Air Force 1', category_id: 'sneakers', filters: { attributes: { brand: ['nike'] } }, featured: true }
    await admin.createCollection(input)
    expect(client.post).toHaveBeenLastCalledWith('/admin/collections', input, undefined)
    await admin.updateCollection('col 1', { description: null })
    expect(client.patch).toHaveBeenLastCalledWith('/admin/collections/col%201', { description: null }, undefined)
    await expect(admin.orderCollections(['col-2', 'col-1'])).resolves.toEqual([{ id: 'col-1' }])
    expect(client.put).toHaveBeenLastCalledWith('/admin/collections/order', { ids: ['col-2', 'col-1'] }, undefined)
    await admin.retireCollection('col-1')
    expect(client.post).toHaveBeenLastCalledWith('/admin/collections/col-1/retire', undefined, undefined)
    await admin.restoreCollection('col-1')
    expect(client.post).toHaveBeenLastCalledWith('/admin/collections/col-1/restore', undefined, undefined)
  })
})
