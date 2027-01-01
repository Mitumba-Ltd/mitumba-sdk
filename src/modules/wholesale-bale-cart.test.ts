import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { WholesaleModule } from './wholesale'
import { MemoryTokenStore } from '../token-store'
import type { BaleCart, BaleCheckout, CreatedBaleCheckout } from '../types'

const cart: BaleCart = {
  groups: [{
    store_id: 'ws_1', store_name: 'Otieno Imports', store_slug: 'otieno', subtotal_minor: 18_000,
    lines: [{
      id: 'line_1', bale_id: 'bale_1', variant_id: 'var_1', title: 'UK Dresses', variant_label: '45 kg', image_url: null, qty: 1, unit_minor: 18_000,
      line_minor: 18_000, quote_id: null, weight_kg: 45, min_order: 1, available: 20, buyable: true, problem: null,
    }],
  }],
  line_count: 1,
  total_minor: 18_000,
}

const money = (minor_units: number) => ({ currency: 'KES', minor_units })

const checkout: BaleCheckout = {
  id: 'co_1', invoice_number: 'INV-20261225-ABCD1234', status: 'awaiting_payment', market_code: 'KE',
  items_total: money(1_800_000), delivery_total: money(170_000), bpf_total: money(90_000), total: money(2_060_000),
  due_at: '2026-12-25T08:30:00.000Z', created_at: '2026-12-25T08:00:00.000Z',
  orders: [{
    order_id: 'bo_1', store_id: 'ws_1', store_name: 'Otieno Imports', bale_id: 'bale_1', title: 'UK Dresses', variant_id: 'var_1', qty: 1,
    fulfillment: 'courier', status: 'pending_payment', items_total: money(1_800_000), delivery_fee: money(170_000), bpf: money(90_000), total: money(2_060_000),
  }],
}

function apiError(status: number, code: string): APIError {
  return new APIError(status, { error: code, message: code })
}

describe('WholesaleModule: the bale cart and checkout', () => {
  let apiClient: APIClient
  let wholesale: WholesaleModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    wholesale = new WholesaleModule(apiClient)
  })

  describe('baleCart', () => {
    it('GETs /listings/bale-cart', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue(cart)
      await expect(wholesale.baleCart()).resolves.toEqual(cart)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/bale-cart', undefined, undefined)
    })

    it('surfaces a signed-out caller', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(apiError(401, 'unauthorized'))
      await expect(wholesale.baleCart()).rejects.toMatchObject({ status: 401, code: 'unauthorized' })
    })
  })

  describe('addToBaleCart', () => {
    it('POSTs a bale variant and quantity', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'line_1', already_in_cart: false, qty: 2, variant_id: 'var_1' })
      const added = await wholesale.addToBaleCart({ bale_id: 'bale_1', variant_id: 'var_1', qty: 2 })
      expect(added).toEqual({ id: 'line_1', already_in_cart: false, qty: 2, variant_id: 'var_1' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-cart/items', { bale_id: 'bale_1', variant_id: 'var_1', qty: 2 }, undefined)
    })

    it('POSTs the line of a quote', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'line_2', already_in_cart: false, qty: 4, quote_id: 'q_1' })
      await wholesale.addToBaleCart({ quote_id: 'q_1' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-cart/items', { quote_id: 'q_1' }, undefined)
    })

    it('surfaces the stock and minimum refusals', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValueOnce(apiError(409, 'not_enough_stock')).mockRejectedValueOnce(apiError(400, 'below_minimum'))
      await expect(wholesale.addToBaleCart({ bale_id: 'bale_1', qty: 99 })).rejects.toMatchObject({ status: 409, code: 'not_enough_stock' })
      await expect(wholesale.addToBaleCart({ bale_id: 'bale_1', qty: 1 })).rejects.toMatchObject({ status: 400, code: 'below_minimum' })
    })
  })

  describe('changeBaleCartQuantity', () => {
    it('PATCHes the line with a quantity, encoding its id', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ id: 'a/b', qty: 3 })
      await expect(wholesale.changeBaleCartQuantity('a/b', 3)).resolves.toEqual({ id: 'a/b', qty: 3 })
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/bale-cart/items/a%2Fb', { qty: 3 }, undefined)
    })

    it('surfaces a quoted line, whose quantity is locked', async () => {
      vi.spyOn(apiClient, 'patch').mockRejectedValue(apiError(409, 'quote_quantity_locked'))
      await expect(wholesale.changeBaleCartQuantity('line_2', 2)).rejects.toMatchObject({ status: 409, code: 'quote_quantity_locked' })
    })
  })

  describe('removeFromBaleCart', () => {
    it('DELETEs the line', async () => {
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ ok: true })
      await expect(wholesale.removeFromBaleCart('line_1')).resolves.toEqual({ ok: true })
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/bale-cart/items/line_1', undefined, undefined)
    })
  })

  describe('createBaleCheckout', () => {
    const input = {
      idempotency_key: 'key-12345678',
      lines: [
        { cart_item_id: 'line_1', fulfillment: 'courier' as const, delivery_quote_id: 'bdq_1', address_id: 'addr_1' },
        { cart_item_id: 'line_2', fulfillment: 'pickup' as const },
      ],
    }

    it('POSTs the picked lines and returns the checkout with its order ids', async () => {
      const created: CreatedBaleCheckout = { checkout, order_ids: ['bo_1'] }
      vi.spyOn(apiClient, 'post').mockResolvedValue(created)
      await expect(wholesale.createBaleCheckout(input)).resolves.toEqual(created)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-checkouts', input, undefined)
    })

    it('surfaces what the checkout refuses', async () => {
      vi.spyOn(apiClient, 'post')
        .mockRejectedValueOnce(apiError(409, 'bale_checkout_unavailable'))
        .mockRejectedValueOnce(apiError(409, 'checkout_payment_in_progress'))
        .mockRejectedValueOnce(apiError(409, 'buyer_profile_required'))
        .mockRejectedValueOnce(apiError(503, 'delivery_unavailable'))
      await expect(wholesale.createBaleCheckout(input)).rejects.toMatchObject({ status: 409, code: 'bale_checkout_unavailable' })
      await expect(wholesale.createBaleCheckout(input)).rejects.toMatchObject({ code: 'checkout_payment_in_progress' })
      await expect(wholesale.createBaleCheckout(input)).rejects.toMatchObject({ code: 'buyer_profile_required' })
      await expect(wholesale.createBaleCheckout(input)).rejects.toMatchObject({ status: 503, code: 'delivery_unavailable' })
    })
  })

  describe('baleCheckout and cancelBaleCheckout', () => {
    it('GETs a checkout by id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ checkout })
      await expect(wholesale.baleCheckout('co_1')).resolves.toEqual({ checkout })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/bale-checkouts/co_1', undefined, undefined)
    })

    it('POSTs a cancel, and surfaces a payment in flight', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValueOnce({ checkout: { ...checkout, status: 'cancelled' } }).mockRejectedValueOnce(apiError(409, 'checkout_payment_in_progress'))
      await expect(wholesale.cancelBaleCheckout('co_1')).resolves.toMatchObject({ checkout: { status: 'cancelled' } })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-checkouts/co_1/cancel', {}, undefined)
      await expect(wholesale.cancelBaleCheckout('co_1')).rejects.toMatchObject({ status: 409, code: 'checkout_payment_in_progress' })
    })

    it('returns 404 for a checkout that is not the caller\'s', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(apiError(404, 'not_found'))
      await expect(wholesale.baleCheckout('other')).rejects.toMatchObject({ status: 404 })
    })
  })
})
