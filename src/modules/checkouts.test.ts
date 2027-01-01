import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient, APIError } from '../client'
import type { Checkout, CreateCheckoutInput } from '../types/checkouts'
import { CheckoutsModule, checkoutRefusal } from './checkouts'

const kes = (minor_units: number) => ({ currency: 'KES', minor_units })

const CHECKOUT: Checkout = {
  id: 'co_1',
  invoice_number: 'INV-20261112-CO1',
  status: 'awaiting_payment',
  market_code: 'KE',
  items_total: kes(570_000),
  delivery_total: kes(65_000),
  bpf_total: kes(28_500),
  total: kes(663_500),
  due_at: '2026-11-12T10:30:00.000Z',
  created_at: '2026-11-12T10:00:00.000Z',
  orders: [
    { order_id: 'ord_a', store_id: 'store_a', items_total: kes(320_000), delivery_fee: kes(25_000), bpf: kes(16_000), total: kes(361_000) },
    { order_id: 'ord_b', store_id: 'store_b', items_total: kes(250_000), delivery_fee: kes(40_000), bpf: kes(12_500), total: kes(302_500) },
  ],
}

const INPUT: CreateCheckoutInput = {
  address_id: 'addr_1',
  idempotency_key: 'intent-0001',
  deliveries: [{ store_id: 'store_a', quote_id: 'q_a' }, { store_id: 'store_b', quote_id: 'q_b' }],
}

describe('CheckoutsModule', () => {
  let client: APIClient
  let checkouts: CheckoutsModule

  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test', token: 'token' })
    checkouts = new CheckoutsModule(client)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe('create', () => {
    it('posts the address, idempotency key and per-shop deliveries to POST /orders/checkout', async () => {
      const response = { checkout: CHECKOUT, order_ids: ['ord_a', 'ord_b'], count: 2 }
      vi.spyOn(client, 'post').mockResolvedValue(response)
      expect(await checkouts.create(INPUT)).toEqual(response)
      expect(client.post).toHaveBeenCalledWith('/orders/checkout', INPUT, undefined)
    })

    it('passes request options through', async () => {
      vi.spyOn(client, 'post').mockResolvedValue({ checkout: CHECKOUT, order_ids: [], count: 0 })
      const signal = new AbortController().signal
      await checkouts.create(INPUT, { signal })
      expect(client.post).toHaveBeenCalledWith('/orders/checkout', INPUT, { signal })
    })

    it('sends the picked cart lines when only some are ordered', async () => {
      vi.spyOn(client, 'post').mockResolvedValue({ checkout: CHECKOUT, order_ids: ['ord_a'], count: 1 })
      const picked = { ...INPUT, listing_ids: ['l_1', 'l_2'] }
      await checkouts.create(picked)
      expect(client.post).toHaveBeenCalledWith('/orders/checkout', picked, undefined)
    })

    it('throws a refusal whose details can be read with checkoutRefusal', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response(
        JSON.stringify({ error: 'listing_unavailable', listings: [{ listing_id: 'l_1', available: 1 }] }),
        { status: 409, headers: { 'content-type': 'application/json' } },
      )))
      const error = await checkouts.create(INPUT).catch((thrown: unknown) => thrown)
      expect(error).toBeInstanceOf(APIError)
      expect((error as APIError).code).toBe('listing_unavailable')
      expect(checkoutRefusal(error)).toEqual({ error: 'listing_unavailable', listings: [{ listing_id: 'l_1', available: 1 }] })
    })
  })

  describe('get', () => {
    it('reads GET /orders/checkouts/:id, encoding the id', async () => {
      vi.spyOn(client, 'get').mockResolvedValue({ checkout: CHECKOUT })
      expect(await checkouts.get('co 1')).toEqual({ checkout: CHECKOUT })
      expect(client.get).toHaveBeenCalledWith('/orders/checkouts/co%201', undefined, undefined)
    })

    it('rejects with the API error when the checkout is not the buyer\'s', async () => {
      vi.spyOn(client, 'get').mockRejectedValue(new APIError(404, { error: 'not_found', message: 'Checkout not found.' }))
      await expect(checkouts.get('co_other')).rejects.toMatchObject({ status: 404, code: 'not_found' })
    })
  })

  describe('cancel', () => {
    it('posts POST /orders/checkouts/:id/cancel, encoding the id, and answers the cancelled checkout', async () => {
      const cancelled = { ...CHECKOUT, status: 'cancelled' as const }
      vi.spyOn(client, 'post').mockResolvedValue({ checkout: cancelled })
      expect(await checkouts.cancel('co 1')).toEqual({ checkout: cancelled })
      expect(client.post).toHaveBeenCalledWith('/orders/checkouts/co%201/cancel', undefined, undefined)
    })

    it('rejects with the refusal while a payment prompt is in flight', async () => {
      vi.spyOn(client, 'post').mockRejectedValue(new APIError(409, { error: 'checkout_payment_in_progress' }))
      await expect(checkouts.cancel('co_1')).rejects.toMatchObject({ status: 409, code: 'checkout_payment_in_progress' })
    })
  })
})

describe('checkoutRefusal', () => {
  it('returns each known refusal body', () => {
    for (const body of [
      { error: 'delivery_required', store_ids: ['store_a'] },
      { error: 'checkout_payment_in_progress', checkout_id: 'co_0' },
      { error: 'delivery_quote_rejected', store_id: null, reason: 'expired' },
      { error: 'delivery_quotes_unavailable' },
      { error: 'invalid_selection' },
      { error: 'store_away', stores: [{ store_id: 'store_a', reason: 'store_away', until: '2026-12-10T00:00:00.000Z' }] },
    ]) expect(checkoutRefusal(new APIError(409, { error: body.error }, body))).toEqual(body)
  })

  it('returns null for anything that is not a checkout refusal', () => {
    expect(checkoutRefusal(new Error('boom'))).toBeNull()
    expect(checkoutRefusal('listing_unavailable')).toBeNull()
    for (const body of [
      { error: 'variant_unavailable', lines: [{ listing_id: 'l_1', variant_id: null }] },
      { error: 'below_minimum', lines: [{ listing_id: 'l_1', variant_id: 'v_1', minimum: 3 }] },
    ]) {
      expect(checkoutRefusal(new APIError(409, { error: body.error, message: '' }, body))).toEqual(body)
    }
    expect(checkoutRefusal(new APIError(500, { error: 'internal_error' }))).toBeNull()
    expect(checkoutRefusal(new APIError(500, { error: 'internal_error' }, 'not json'))).toBeNull()
    expect(checkoutRefusal(new APIError(500, { error: 'internal_error' }, { error: 42 }))).toBeNull()
    expect(checkoutRefusal(new APIError(500, { error: 'internal_error' }, { error: 'internal_error' }))).toBeNull()
  })
})

describe('cross-border checkout', () => {
  const client = new APIClient({ baseUrl: 'https://api.mitumba.test', token: 'token' })
  const checkouts = new CheckoutsModule(client)
  afterEach(() => vi.restoreAllMocks())

  it('quotes the cart, the whole of it or the pieces named', async () => {
    const answer = {
      buyer_market: 'KE',
      groups: [{ seller_market: 'XX', cross_border: true, listing_ids: ['l_1'], seller: { currency: 'XTS', minor_units: 40_000 },
        quote: { id: 'q_1', buyer: kes(200_000), rate_micros: 20_000_000, margin_bps: 300, quoted_at: '2026-12-31T10:00:00.000Z', expires_at: '2026-12-31T10:15:00.000Z' } }],
    }
    const post = vi.spyOn(client, 'post').mockResolvedValue(answer)
    expect(await checkouts.quoteCrossBorder()).toEqual(answer)
    expect(post).toHaveBeenCalledWith('/orders/checkout/cross-border/quotes', {}, undefined)
    await checkouts.quoteCrossBorder({ listing_ids: ['l_1'] })
    expect(post).toHaveBeenLastCalledWith('/orders/checkout/cross-border/quotes', { listing_ids: ['l_1'] }, undefined)
  })

  it('checks out one quote and reads what the buyer pays', async () => {
    const input = { quote_id: 'q_1', address_id: 'addr_1', idempotency_key: 'intent-0001', deliveries: [{ store_id: 'store_a', quote_id: 'd_a' }] }
    const answer = { checkout: CHECKOUT, cross_border: { quote_id: 'q_1', buyer_total: kes(232_800), rate_micros: 20_000_000, margin_bps: 300, quote_expires_at: '2026-12-31T10:15:00.000Z', orders: [{ order_id: 'ord_a', buyer_amount: kes(232_800) }] }, order_ids: ['ord_a'], count: 1 }
    const post = vi.spyOn(client, 'post').mockResolvedValue(answer)
    expect(await checkouts.createCrossBorder(input)).toEqual(answer)
    expect(post).toHaveBeenCalledWith('/orders/checkout/cross-border', input, undefined)
  })

  it('reads the refusals of a quote', () => {
    for (const code of ['cross_border_unavailable', 'quote_not_found', 'quote_expired', 'quote_superseded', 'quote_used', 'quote_stale', 'quote_mismatch', 'rate_unavailable', 'quote_failed']) {
      expect(checkoutRefusal(new APIError(409, { error: code, message: '' }, { error: code }))).toEqual({ error: code })
    }
  })
})
