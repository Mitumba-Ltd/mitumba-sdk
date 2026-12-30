export interface WishlistListing {
  id: string
  title: string
  price: number
  condition: string
  size: string | null
  image_url: string | null
  media?: string[]
  /** The price when the buyer saved the piece. Absent from an older server. */
  price_at_save?: number
  /** The price now (the same as `price`). */
  current_price?: number
  /** Whole percent `current_price` is below `price_at_save`; 0 for no change or a rise. */
  drop_percent?: number
  /** True when the piece can no longer be bought (sold, removed or out of stock). */
  sold?: boolean
}
