import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient } from '../client'
import { CartModule } from './cart'

describe('CartModule', () => {
  let apiClient: APIClient
  let cartModule: CartModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    cartModule = new CartModule(apiClient)
  })

  describe('list', () => {
    it('calls GET /listings/cart', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await cartModule.list()
      expect(apiClient.get).toHaveBeenCalledWith('/listings/cart', undefined, undefined)
    })
  })

  describe('add', () => {
    it('calls POST /listings/cart/:listingId', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ ok: true })
      await cartModule.add('lst_1')
      expect(apiClient.post).toHaveBeenCalledWith('/listings/cart/lst_1', undefined, undefined)
    })
  })

  describe('lines by variant', () => {
    it('adds a line with its variant and quantity', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ ok: true, already_in_cart: false, quantity: 2, variant_id: 'v 1' })
      await expect(cartModule.addLine('lst 1', { variant_id: 'v 1', quantity: 2 })).resolves.toMatchObject({ variant_id: 'v 1' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/cart/lst%201', { variant_id: 'v 1', quantity: 2 }, undefined)
    })

    it('changes a line in place', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ ok: true, quantity: 1, variant_id: 'v2' })
      await cartModule.changeLine('lst_1', { variant_id: 'v1', new_variant_id: 'v2' })
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/cart/lst_1', { variant_id: 'v1', new_variant_id: 'v2' }, undefined)
    })

    it('removes one line by its variant', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      await cartModule.removeLine('lst_1', 'v/1')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/cart/lst_1?variant_id=v%2F1', undefined, undefined)
    })

    it('passes a refusal through', async () => {
      const refusal = new Error('Choose the options first.')
      vi.spyOn(apiClient, 'post').mockRejectedValue(refusal)
      await expect(cartModule.addLine('lst_1', {})).rejects.toBe(refusal)
    })
  })

  describe('remove', () => {
    it('calls DELETE /listings/cart/:listingId', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      await cartModule.remove('lst_1')
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/cart/lst_1', undefined, undefined)
    })
  })

  describe('updateQuantity', () => {
    it('calls PATCH /listings/cart/:listingId with quantity', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ ok: true, quantity: 3 })
      const result = await cartModule.updateQuantity('lst_1', 3)
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/cart/lst_1', { quantity: 3 }, undefined)
      expect(result).toEqual({ ok: true, quantity: 3 })
    })
  })

  describe('checkout', () => {
    it('calls POST /orders/checkout', async () => {
      const mockResponse = { order_ids: ['ord_1', 'ord_2'], count: 2 }
      vi.spyOn(apiClient, 'post').mockResolvedValue(mockResponse)
      const result = await cartModule.checkout()
      expect(apiClient.post).toHaveBeenCalledWith('/orders/checkout', undefined, undefined)
      expect(result).toEqual(mockResponse)
    })
  })
})
