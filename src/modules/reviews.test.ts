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

  describe('own review (edit window)', () => {
    it('updates, deletes and reads the caller\u2019s review of an order', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ review: { id: 'rev 1' } })
      vi.spyOn(apiClient, 'delete').mockResolvedValue({ deleted: true })
      vi.spyOn(apiClient, 'get').mockResolvedValue({ order_id: 'o/1', review: null, review_until: null, reviewable: false })
      await reviewsModule.updateReview('store 1', 'rev 1', { rating: 4, comment: null, photos: [] })
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/stores/store%201/reviews/rev%201', { rating: 4, comment: null, photos: [] }, undefined)
      expect(await reviewsModule.deleteReview('store_1', 'rev_1')).toEqual({ deleted: true })
      expect(apiClient.delete).toHaveBeenCalledWith('/listings/stores/store_1/reviews/rev_1', undefined, undefined)
      await reviewsModule.getMyOrderReview('o/1')
      expect(apiClient.get).toHaveBeenCalledWith('/listings/reviews/orders/o%2F1', undefined, undefined)
    })
  })

  describe('the review form: piece and shop ratings and two answers', () => {
    it('create sends the piece rating, the shop rating and the answers as given', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'r1', editable_until: 't' })
      const input = { order_id: 'o1', piece_rating: 4, shop_rating: 5, matched_photos: 'mostly' as const, on_time: 'late' as const, comment: 'Lovely' }
      await reviewsModule.create('store_1', input)
      expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/reviews', input, undefined)
    })

    it('create still takes one rating', async () => {
      vi.spyOn(apiClient, 'post').mockResolvedValue({ id: 'r1' })
      await reviewsModule.create('store_1', { order_id: 'o1', rating: 5 })
      expect(apiClient.post).toHaveBeenCalledWith('/listings/stores/store_1/reviews', { order_id: 'o1', rating: 5 }, undefined)
    })

    it('updateReview sends the new fields', async () => {
      vi.spyOn(apiClient, 'patch').mockResolvedValue({ review: {} })
      await reviewsModule.updateReview('store_1', 'r1', { piece_rating: 1, on_time: 'yes', matched_photos: 'no' })
      expect(apiClient.patch).toHaveBeenCalledWith('/listings/stores/store_1/reviews/r1', { piece_rating: 1, on_time: 'yes', matched_photos: 'no' }, undefined)
    })

    it('list reads the piece rating average and each review\'s fields', async () => {
      const page = { data: [{ id: 'r1', rating: 5, piece_rating: 4, shop_rating: 5, matched_photos: 'yes', on_time: null }], total: 1, avg_rating: 5, avg_piece_rating: 4, piece_rating_count: 1, rating_counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 }, page: 1, page_size: 20, has_more: false }
      vi.spyOn(apiClient, 'get').mockResolvedValue(page)
      const result = await reviewsModule.list('store_1')
      expect(result.avg_piece_rating).toBe(4)
      expect(result.data[0]?.matched_photos).toBe('yes')
    })
  })
})

describe('ReviewsModule eligibility reasons', () => {
  it('returns the reason of every order next to the reviewable ones', async () => {
    const apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    const reviews = new ReviewsModule(apiClient)
    const answer = { data: [], orders: [{ order_id: 'o1', listing_title: null, listing_image_url: null, total: 1000, delivered_at: null, review_until: null, reason: 'in_dispute' as const }] }
    vi.spyOn(apiClient, 'get').mockResolvedValue(answer)
    const result = await reviews.getReviewableOrders('s1')
    expect(result.orders?.[0]?.reason).toBe('in_dispute')
    expect(apiClient.get).toHaveBeenCalledWith('/listings/stores/s1/reviews/eligible', undefined, undefined)
  })
})
