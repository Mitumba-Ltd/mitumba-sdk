import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { WholesaleModule } from './wholesale'
import { MemoryTokenStore } from '../token-store'
import type { NewBaleInput, SetBaleVariantsInput } from '../types'

describe('WholesaleModule: the bale catalogue', () => {
  let apiClient: APIClient
  let wholesale: WholesaleModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    wholesale = new WholesaleModule(apiClient)
  })

  const variants: SetBaleVariantsInput = {
    options: [
      { label: 'Grade', attribute_id: 'grade', values: [{ label: 'Cream' }, { label: 'Grade A' }] },
      { label: 'Weight', size_system_id: 'bale-kg', values: [{ label: '45 kg' }] },
    ],
    variants: [
      { values: ['Cream', '45 kg'], price: 22000, stock_quantity: 4, est_pieces_min: 180, est_pieces_max: 220 },
      { values: ['Grade A', '45 kg'], price: 18000, stock_quantity: 6, min_order: 2, sku: 'LOT-7' },
    ],
  }

  it('reads the bale category tree and what a category asks for', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
    await wholesale.baleCategories()
    expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/categories', undefined, undefined)
    await wholesale.baleCategoryAttributes('bale-ladies-tops')
    expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/categories/bale-ladies-tops/attributes', undefined, undefined)
  })

  it('creates a bale with attributes, options and variants', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'bale_1', status: 'draft' })
    const input: NewBaleInput = {
      title: 'UK ladies tops', category_id: 'bale-ladies-tops', attributes: { bale_type: 'original', size_spread: ['m', 'l'] },
      contents: null, includes: ['Strapped'], arrived_on: '2026-12-01', depot_id: 'depot_1', ...variants,
    }
    expect(await wholesale.createBale(input)).toEqual({ id: 'bale_1', status: 'draft' })
    expect(apiClient.post).toHaveBeenCalledWith('/listings/bales', input, undefined)
  })

  it('passes a refused publish through as an APIError', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(422, { error: 'not_ready', message: 'Add the bale type first.' }))
    await expect(wholesale.createBale({ title: 'x', category_id: 'bale-ladies-tops', status: 'active' })).rejects.toMatchObject({ status: 422, code: 'not_ready' })
  })

  it('sets and changes a bale\'s variants', async () => {
    vi.spyOn(apiClient, 'put').mockResolvedValue({ id: 'bale_1' })
    await wholesale.setBaleVariants('bale_1', variants)
    expect(apiClient.put).toHaveBeenCalledWith('/listings/bales/bale_1/variants', variants, undefined)
    vi.spyOn(apiClient, 'patch').mockResolvedValue({ ok: true })
    await wholesale.updateBaleVariants('bale_1', { variants: [{ id: 'v1', price: 17000, weight_kg: 50 }] })
    expect(apiClient.patch).toHaveBeenCalledWith('/listings/bales/bale_1/variants', { variants: [{ id: 'v1', price: 17000, weight_kg: 50 }] }, undefined)
  })

  it('passes invalid variants through as an APIError', async () => {
    vi.spyOn(apiClient, 'put').mockRejectedValue(new APIError(400, { error: 'invalid_variants', message: 'Each bale needs its weight in kg.' }))
    await expect(wholesale.setBaleVariants('bale_1', variants)).rejects.toMatchObject({ code: 'invalid_variants' })
  })

  it('uploads and removes an option value photo', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ r2_key: 'k', url: 'u' })
    await wholesale.uploadBaleOptionValueImage('bale_1', 'val 1', new Blob(['x']))
    const [path, body] = vi.mocked(apiClient.post).mock.calls[0]!
    expect(path).toBe('/listings/bales/bale_1/option-values/val%201/image')
    expect((body as FormData).get('file')).toBeInstanceOf(Blob)
    vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
    await wholesale.removeBaleOptionValueImage('bale_1', 'val_1')
    expect(apiClient.delete).toHaveBeenCalledWith('/listings/bales/bale_1/option-values/val_1/image', undefined, undefined)
  })

  it('passes a missing option value through as an APIError', async () => {
    vi.spyOn(apiClient, 'delete').mockRejectedValue(new APIError(404, { error: 'not_found', message: 'Option value not found.' }))
    await expect(wholesale.removeBaleOptionValueImage('bale_1', 'nope')).rejects.toMatchObject({ status: 404 })
  })

  it('edits a bale and orders a variant', async () => {
    vi.spyOn(apiClient, 'patch').mockResolvedValue({ ok: true })
    await wholesale.updateBale('bale_1', { attributes: { grade: null }, contents: [{ label: 'Tops', share: 100 }] })
    expect(apiClient.patch).toHaveBeenCalledWith('/listings/bales/bale_1', { attributes: { grade: null }, contents: [{ label: 'Tops', share: 100 }] }, undefined)
    vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'o1', variant_id: 'v1', qty: 2, total_minor: 36000, bpf_minor: 0, amount_due_minor: 36000 })
    await wholesale.createBaleOrder({ bale_id: 'bale_1', variant_id: 'v1', fulfillment: 'pickup' })
    expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-orders', { bale_id: 'bale_1', variant_id: 'v1', fulfillment: 'pickup' }, undefined)
  })

  it('passes the feed filters as query parameters', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], limit: 24, offset: 0 })
    await wholesale.wholesaleFeed({ category: 'bale-ladies', grade: 'a,b', min_weight: 40, sort: 'price_asc' })
    expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/feed', { category: 'bale-ladies', grade: 'a,b', min_weight: 40, sort: 'price_asc' }, undefined)
  })
})
