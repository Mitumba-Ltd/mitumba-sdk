import { describe, expect, it } from 'vitest'
import { cartGroupsByMarket } from './cart-markets'
import type { CartItem } from '../types/cart'

const line = (listing_id: string, market_code: string | null | undefined, extra: Partial<CartItem> = {}): CartItem => ({
  listing_id, title: listing_id, price: 100, condition: 'good', size: null, quantity: 1, status: 'active', stock_quantity: 1, available_quantity: 1,
  store_id: 's', store_name: 'S', store_slug: 's', image_url: null, delivery_fee: 0,
  ...(market_code === undefined ? {} : { market_code, currency_code: market_code ? `${market_code}C` : null, market_orderable: market_code === 'KE' }), ...extra,
})

describe('cartGroupsByMarket', () => {
  it('groups lines by market in order, with their listing ids once each', () => {
    const groups = cartGroupsByMarket([line('a', 'KE'), line('b', 'XX'), line('c', 'KE'), line('c', 'KE', { variant_id: 'v2' }), line('d', null), line('e', undefined)])
    expect(groups.map((group) => [group.market_code, group.currency_code, group.market_orderable, group.listing_ids])).toEqual([
      ['KE', 'KEC', true, ['a', 'c']],
      ['XX', 'XXC', false, ['b']],
      [null, null, false, ['d', 'e']],
    ])
    expect(groups[0]!.items).toHaveLength(3)
    expect(cartGroupsByMarket([])).toEqual([])
  })
})
