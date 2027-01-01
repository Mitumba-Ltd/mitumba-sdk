import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { WholesaleModule, forWholesaleStore } from './wholesale'
import { MemoryTokenStore } from '../token-store'
import type { BaleQuote, BaleQuoteRequest, BaleQuoteRequestDetail, BaleQuoteTerms, StoreBaleQuoteRequest } from '../types'

const request: BaleQuoteRequest = {
  id: 'req_1', kind: 'category', status: 'open', subject: 'Tops & blouses', bale_id: null, variant_id: null, category_id: 'bale-ladies-tops',
  grade_value_id: null, qty_bales: 2, qty_kg: null, destination_county: 'Kisumu', needed_by: '2026-12-30', note: null, est_value_minor: 30_000,
  expires_at: '2026-12-19T08:00:00.000Z', created_at: '2026-12-12T08:00:00.000Z', accepted_quote_id: null, targets: 5, quotes: 0, live_quotes: 0, order_id: null, declined: 1,
  cheapest_quote: { id: "q1", store_id: "ws1", store_name: "Store One", unit_minor: 17000, total_minor: 34000, valid_until: "2026-12-14T08:00:00.000Z" }, image_url: null,
}

const quote: BaleQuote = {
  id: 'q_1', request_id: 'req_1', store_id: 'ws_1', bale_id: 'bale_1', variant_id: 'var_1', qty: 2, unit_minor: 16_500, total_minor: 33_000,
  fulfilment: 'both', note: null, valid_until: '2026-12-14T08:00:00.000Z', status: 'live', created_at: '2026-12-12T09:00:00.000Z',
}

function apiError(status: number, code: string): APIError {
  return new APIError(status, { error: code, message: code })
}

describe('WholesaleModule: requests for quotes', () => {
  let apiClient: APIClient
  let wholesale: WholesaleModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    wholesale = new WholesaleModule(apiClient)
  })

  describe('requestQuotes', () => {
    it('POSTs /listings/bale-requests and returns the request', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue(request)
      const input = { category_id: 'bale-ladies-tops', grade: 'A' as const, qty: 2, address_id: 'addr_1', needed_by: '2026-12-30' }
      await expect(wholesale.requestQuotes(input)).resolves.toEqual(request)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-requests', input, undefined)
    })

    it('passes a bale request in kilograms through', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ ...request, kind: 'bale', bale_id: 'bale_1', qty_bales: 3, qty_kg: 100 })
      await wholesale.requestQuotes({ bale_id: 'bale_1', kg: 100, address_id: 'addr_1', needed_by: '2026-12-30' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-requests', { bale_id: 'bale_1', kg: 100, address_id: 'addr_1', needed_by: '2026-12-30' }, undefined)
    })

    it('surfaces the limit and the business-profile refusals', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValueOnce(apiError(409, 'too_many_requests')).mockRejectedValueOnce(apiError(409, 'buyer_profile_required'))
      await expect(wholesale.requestQuotes({ category_id: 'c', qty: 1, address_id: 'a', needed_by: '2026-12-30' })).rejects.toMatchObject({ status: 409, code: 'too_many_requests' })
      await expect(wholesale.requestQuotes({ category_id: 'c', qty: 9, address_id: 'a', needed_by: '2026-12-30' })).rejects.toMatchObject({ code: 'buyer_profile_required' })
    })
  })

  describe('myQuoteRequests and quoteRequest', () => {
    it('GETs the list and one request, encoding the id', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: [request] })
      await expect(wholesale.myQuoteRequests()).resolves.toEqual({ data: [request] })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/bale-requests/mine', undefined, undefined)
      const detail: BaleQuoteRequestDetail = {
        ...request, quotes: [{ ...quote, store: { id: 'ws_1', name: 'Store', slug: 'store', verified: true }, bale_title: 'UK tops', message_url: '/inbox?resolve=general&storeId=ws_1' }],
        wholesalers: [{ store_id: 'ws_1', name: 'Store', status: 'quoted', decline_note: null, message_url: '/inbox?resolve=general&storeId=ws_1' }],
      }
      vi.mocked(apiClient.get).mockResolvedValueOnce(detail)
      await expect(wholesale.quoteRequest('req/1')).resolves.toEqual(detail)
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/bale-requests/req%2F1', undefined, undefined)
    })

    it('surfaces a 404 for a request that is not the caller\'s', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(apiError(404, 'request_not_found'))
      await expect(wholesale.quoteRequest('other')).rejects.toMatchObject({ status: 404, code: 'request_not_found' })
    })
  })

  describe('cancelQuoteRequest', () => {
    it('POSTs the cancel route', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'req_1', status: 'cancelled' })
      await expect(wholesale.cancelQuoteRequest('req_1')).resolves.toEqual({ id: 'req_1', status: 'cancelled' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-requests/req_1/cancel', {}, undefined)
    })

    it('surfaces request_closed', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(apiError(409, 'request_closed'))
      await expect(wholesale.cancelQuoteRequest('req_1')).rejects.toMatchObject({ code: 'request_closed' })
    })
  })

  describe('acceptQuote', () => {
    const terms: BaleQuoteTerms = { quote_id: 'q_1', request_id: 'req_1', bale_id: 'bale_1', variant_id: 'var_1', qty: 2, unit_minor: 16_500, total_minor: 33_000, fulfilment: 'both', valid_until: quote.valid_until, available: 20 }

    it('POSTs the accept route with an empty body by default, and with the fulfilment when given', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue(terms)
      await expect(wholesale.acceptQuote('q_1')).resolves.toEqual(terms)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-quotes/q_1/accept', {}, undefined)
      await wholesale.acceptQuote('q_1', { fulfillment: 'courier' })
      expect(apiClient.post).toHaveBeenLastCalledWith('/listings/bale-quotes/q_1/accept', { fulfillment: 'courier' }, undefined)
    })

    it('surfaces stock and expiry refusals', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValueOnce(apiError(409, 'not_enough_stock')).mockRejectedValueOnce(apiError(409, 'quote_expired'))
      await expect(wholesale.acceptQuote('q_1')).rejects.toMatchObject({ code: 'not_enough_stock' })
      await expect(wholesale.acceptQuote('q_1')).rejects.toMatchObject({ code: 'quote_expired' })
    })

    it('places the order from the quote with createBaleOrder and quote_id', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'ord_1' })
      await wholesale.createBaleOrder({ bale_id: 'bale_1', variant_id: 'var_1', qty: 2, fulfillment: 'pickup', quote_id: 'q_1' })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/bale-orders', { bale_id: 'bale_1', variant_id: 'var_1', qty: 2, fulfillment: 'pickup', quote_id: 'q_1' }, undefined)
    })
  })

  describe('store side', () => {
    const storeRequest: StoreBaleQuoteRequest = {
      ...request, targets: null, quotes: null, live_quotes: null, order_id: null,
      buyer: { display_name: 'Achieng', business_name: null, county: 'Kisumu' }, target_status: 'pending', decline_note: null, others_asked: 4, my_quote: null, can_answer: true,
    }

    it('GETs the store\'s requests with filters and the store header', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [storeRequest], limit: 50, offset: 0 })
      const options = forWholesaleStore('ws_1')
      await expect(wholesale.quoteRequestsForStore({ status: 'quoted', kind: 'category' }, options)).resolves.toEqual({ data: [storeRequest], limit: 50, offset: 0 })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/wholesale/requests', { status: 'quoted', kind: 'category' }, options)
      await wholesale.quoteRequestsForStore()
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/wholesale/requests', undefined, undefined)
    })

    it('POSTs a quote and a decline', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValueOnce(quote).mockResolvedValueOnce({ id: 'req_1', target_status: 'declined' }).mockResolvedValueOnce({ id: 'req_1', target_status: 'declined' })
      const input = { variant_id: 'var_1', qty: 2, unit_minor: 16_500, fulfilment: 'both' as const, validity_hours: 48 }
      await expect(wholesale.sendQuote('req_1', input)).resolves.toEqual(quote)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/wholesale/requests/req_1/quote', input, undefined)
      await wholesale.declineQuoteRequest('req_1', { note: 'Sold out' })
      expect(apiClient.post).toHaveBeenLastCalledWith('/listings/wholesale/requests/req_1/decline', { note: 'Sold out' }, undefined)
      await wholesale.declineQuoteRequest('req_1')
      expect(apiClient.post).toHaveBeenLastCalledWith('/listings/wholesale/requests/req_1/decline', {}, undefined)
    })

    it('surfaces the store refusals', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValueOnce(apiError(422, 'above_listing_price')).mockRejectedValueOnce(apiError(404, 'request_not_found'))
      await expect(wholesale.sendQuote('req_1', { variant_id: 'v', qty: 1, unit_minor: 99_999, fulfilment: 'pickup', validity_hours: 24 })).rejects.toMatchObject({ status: 422, code: 'above_listing_price' })
      await expect(wholesale.declineQuoteRequest('other')).rejects.toMatchObject({ status: 404 })
      vi.spyOn(apiClient, 'get').mockRejectedValue(apiError(403, 'store_forbidden'))
      await expect(wholesale.quoteRequestsForStore()).rejects.toMatchObject({ status: 403, code: 'store_forbidden' })
    })
  })
})
