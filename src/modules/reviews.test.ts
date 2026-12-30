import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { ReviewsModule } from './reviews'

describe('ReviewsModule', () => {
  let apiClient: APIClient
  let reviewsModule: ReviewsModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    reviewsModule = new ReviewsModule(apiClient)
  })

  describe('list', () => {
    it('calls GET /listings/stores/:storeId/reviews without page', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], total: 0, avg_rating: 0, rating_counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, page: 1, page_size: 20, has_more: false })
      await reviewsModule.list('store_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/reviews', undefined, undefined)
    })

    it('calls GET /listings/stores/:storeId/reviews with page', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], total: 0, avg_rating: 0, rating_counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, page: 2, page_size: 20, has_more: true })
      await reviewsModule.list('store_1', 2)
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/reviews', { page: 2 }, undefined)
    })

    it('sends the filters: one rating, with photos and a topic', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], total: 0, avg_rating: 0, rating_counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, page: 1, page_size: 20, has_more: false })
      await reviewsModule.list('store_1', { page: 3, rating: 5, with_photos: true, topic: 'fit' })
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/reviews', { page: 3, rating: 5, with_photos: 1, topic: 'fit' }, undefined)
      await reviewsModule.list('store_1', { with_photos: false })
      expect(apiClient.get).toHaveBeenLastCalledWith('/listings/stores/store_1/reviews', undefined, undefined)
    })
  })

  describe('create', () => {
    it('calls POST /listings/stores/:storeId/reviews', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'rev_1' })
      const input = { rating: 5, comment: 'Great store!', order_id: 'order_1' }
      const result = await reviewsModule.create('store_1', input)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/reviews', input, undefined)
      expect(result).toEqual({ id: 'rev_1' })
    })
  })

  describe('getReviewableOrders', () => {
    it('writes or edits the shop reply, and passes a locked reply through', async () => {
      const reply = { id: 'rr1', body: 'Thank you!', created_at: 't', updated_at: 't', editable_until: 'u' }
      vi.spyOn(apiClient, 'put').mockResolvedValue(reply)
      expect(await reviewsModule.reply('store 1', 'review 1', 'Thank you!')).toEqual(reply)
      expect(apiClient.put).toHaveBeenCalledWith('/listings/stores/store%201/reviews/review%201/reply', { body: 'Thank you!' }, undefined)
      vi.spyOn(apiClient, 'put').mockRejectedValue(new APIError(409, { error: 'reply_locked' }))
      await expect(reviewsModule.reply('store_1', 'r1', 'Later')).rejects.toMatchObject({ code: 'reply_locked' })
    })

    it('calls GET /listings/stores/:storeId/reviews/eligible', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
      await reviewsModule.getReviewableOrders('store_1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/store_1/reviews/eligible', undefined, undefined)
    })
  })
})
