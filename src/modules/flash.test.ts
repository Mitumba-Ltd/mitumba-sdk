import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import { AdminModule } from './admin'
import { NotificationsModule } from './notifications'

describe('pop-up alerts', () => {
  let client: APIClient
  beforeEach(() => { client = new APIClient({ baseUrl: 'https://api.mitumba.test' }) })

  it('lists a surface\'s alerts and answers one', async () => {
    const notifications = new NotificationsModule(client)
    vi.spyOn(client, 'get').mockResolvedValue({ data: [], enabled: true })
    await expect(notifications.listFlashes('web')).resolves.toEqual({ data: [], enabled: true })
    expect(client.get).toHaveBeenLastCalledWith('/notify/notifications/flash', { surface: 'web' }, undefined)
    vi.spyOn(client, 'post').mockResolvedValue({ item: {}, unread: 0, next: null })
    await notifications.resolveFlash('f/1', { answer: 'secure', surface: 'web' })
    expect(client.post).toHaveBeenLastCalledWith('/notify/notifications/flash/f%2F1/resolve', { answer: 'secure', surface: 'web' }, undefined)
  })

  it('calls each service update route', async () => {
    const admin = new AdminModule(client)
    vi.spyOn(client, 'get').mockResolvedValue({ data: [{ id: 'su' }] })
    await expect(admin.listServiceUpdates()).resolves.toEqual([{ id: 'su' }])
    expect(client.get).toHaveBeenLastCalledWith('/admin/service-updates', undefined, undefined)
    vi.spyOn(client, 'post').mockResolvedValue({ id: 'su' })
    const input = { title: 'T', body: 'B', audience: 'county' as const, county: 'Nairobi', duration_hours: 6 }
    await admin.createServiceUpdate(input)
    expect(client.post).toHaveBeenLastCalledWith('/admin/service-updates', input, undefined)
    await admin.testServiceUpdate(input)
    expect(client.post).toHaveBeenLastCalledWith('/admin/service-updates/test', input, undefined)
    await admin.approveServiceUpdate('su 1')
    expect(client.post).toHaveBeenLastCalledWith('/admin/service-updates/su%201/approve', undefined, undefined)
    await admin.rejectServiceUpdate('su')
    expect(client.post).toHaveBeenLastCalledWith('/admin/service-updates/su/reject', undefined, undefined)
    await admin.endServiceUpdate('su')
    expect(client.post).toHaveBeenLastCalledWith('/admin/service-updates/su/end', undefined, undefined)
  })
})
