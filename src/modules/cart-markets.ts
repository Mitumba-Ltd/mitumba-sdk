import type { CartItem } from '../types/cart'

/** The lines of a cart in one market: one checkout (`checkouts.create({ listing_ids })`). */
export interface CartMarketGroup {
  /** Null for lines whose market cannot be found: checkout refuses them. */
  market_code: string | null
  currency_code: string | null
  /** False when the market takes no orders yet, or is not known. */
  market_orderable: boolean
  items: CartItem[]
  /** The listing ids of the group, for `checkouts.create`. */
  listing_ids: string[]
}

/**
 * Group cart lines by their market, in the order each market first appears. A line from an older server, with no market, is
 * put with the lines whose market is unknown.
 */
export function cartGroupsByMarket(items: readonly CartItem[]): CartMarketGroup[] {
  const groups = new Map<string, CartMarketGroup>()
  for (const item of items) {
    const code = item.market_code ?? null
    const key = code ?? ''
    const group = groups.get(key) ?? { market_code: code, currency_code: item.currency_code ?? null, market_orderable: item.market_orderable === true, items: [], listing_ids: [] }
    group.items.push(item)
    if (!group.listing_ids.includes(item.listing_id)) group.listing_ids.push(item.listing_id)
    groups.set(key, group)
  }
  return [...groups.values()]
}
