import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import { AdminModule } from './admin'

describe('AdminModule picture uploads', () => {
  let client: APIClient
  let admin: AdminModule
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    admin = new AdminModule(client)
    vi.spyOn(client, 'post').mockResolvedValue({ id: 'x', image_url: 'https://cdn.mitumba.stanl.ink/p.webp' })
  })

  it('posts the file as multipart form data to the category route', async () => {
    const file = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' })
    await expect(admin.uploadCategoryPicture('kids sets', file)).resolves.toMatchObject({ id: 'x' })
    const [path, body, options] = vi.mocked(client.post).mock.calls[0]!
    expect(path).toBe('/admin/categories/kids%20sets/picture')
    expect(body).toBeInstanceOf(FormData)
    expect((body as FormData).get('file')).toBeInstanceOf(Blob)
    expect(options).toBeUndefined()
  })

  it('posts the file as multipart form data to the collection route', async () => {
    const file = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' })
    const controller = new AbortController()
    await admin.uploadCollectionPicture('col-1', file, { signal: controller.signal })
    const [path, body, options] = vi.mocked(client.post).mock.calls[0]!
    expect(path).toBe('/admin/collections/col-1/picture')
    expect((body as FormData).get('file')).toBeInstanceOf(Blob)
    expect(options).toEqual({ signal: controller.signal })
  })

  it('passes the worker\'s refusals through', async () => {
    vi.mocked(client.post).mockRejectedValueOnce(Object.assign(new Error('Upload a WebP, JPEG or PNG picture.'), { status: 400, code: 'invalid_image' }))
    await expect(admin.uploadCategoryPicture('sneakers', new Blob(['x']))).rejects.toMatchObject({ status: 400, code: 'invalid_image' })
  })
})
