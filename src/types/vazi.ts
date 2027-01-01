/** A point on the look photo, in percent of its width and height. */
export interface VAZIHotspot {
  x: number
  y: number
}

export interface VAZIOutfitItem {
  id: string
  title: string
  price: number
  /** The piece's photo in `matched_colour` when the listing has one, otherwise its cover photo. */
  imageUrl: string
  /**
   * The palette colour the piece matched the outfit on, as a lower-case hex (`#rrggbb`).
   * `null` when it matched on no colour; absent from responses that predate it.
   */
  matched_colour?: string | null
  /**
   * The listing's label for `matched_colour` (for example `Navy`) when it has a photo in that colour,
   * in which case `imageUrl` is that photo. `null` otherwise; absent from responses that predate it.
   */
  matched_colour_name?: string | null
  /**
   * Where the piece sits on the look photo, in percent of the photo's width (`x`) and height (`y`), 0 to 100.
   * `null` when unknown, in which case show the piece in the list only. Absent from responses that predate it.
   */
  hotspot?: VAZIHotspot | null
}

export interface VAZIOutfit {
  id: string
  name: string
  items: VAZIOutfitItem[]
  total_price: number
  webm_url: string | null
  mp4_url: string | null
  has_video: boolean
  item_count: number
}

export interface VaziFeedParams {
  limit?: number
  offset?: number
  featuring?: string
}

export interface VAZIOutfitDetailItem {
  id: string
  title: string
  price: number
  condition: string
  size: string | null
  store_name: string | null
  store_slug: string | null
  /** The piece's photo in `matched_colour` when the listing has one, otherwise its cover photo. */
  image_url: string | null
  /**
   * The palette colour the piece matched the outfit on, as a lower-case hex (`#rrggbb`).
   * `null` when it matched on no colour; absent from responses that predate it.
   */
  matched_colour?: string | null
  /**
   * The listing's label for `matched_colour` when it has a photo in that colour, in which case
   * `image_url` is that photo. `null` otherwise; absent from responses that predate it.
   */
  matched_colour_name?: string | null
  /**
   * Where the piece sits on the look photo, in percent of the photo's width (`x`) and height (`y`), 0 to 100.
   * `null` when unknown, in which case show the piece in the list only. Absent from responses that predate it.
   */
  hotspot?: VAZIHotspot | null
}

export interface VAZIOutfitDetail {
  id: string
  name: string
  total_price: number
  webm_url: string | null
  store_name: string | null
  store_slug: string | null
  items: VAZIOutfitDetailItem[]
}

export interface VaziFeedResponse {
  outfits: VAZIOutfit[]
  total: number
  limit: number
  offset: number
}
