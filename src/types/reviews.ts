export interface Review {
  id: string
  store_id: string
  buyer_id: string
  order_id: string | null
  rating: number
  comment: string | null
  author_name: string | null
  created_at: string
  /** The shop's public reply, shown as the shop's name, or null. */
  reply?: ReviewReply | null
  /** What the reviewer bought in the order reviewed, with its options ("Bought: Black, 42"). Empty without an order. */
  bought?: Array<{ listing_id: string; title: string | null; options: Array<{ label: string; value: string }>; variant_label: string }>
}

/** A shop's one public reply to a review. Editable for 24 hours after it is first written. */
export interface ReviewReply {
  id: string
  body: string
  /** The shop's name, which the reply is shown as. Absent on the reply a shop gets back when writing it. */
  store_name?: string
  created_at: string
  updated_at: string
  /** Until when the shop can still edit it. */
  editable_until: string
}

export interface CreateReviewInput {
  rating: number
  comment?: string
  /** The delivered/completed order being reviewed. Required: the server rejects a review without it,
   * and each order may be reviewed at most once. */
  order_id: string
}

/** A page of a store's reviews, with aggregate rating data for the whole store. */
export interface StoreReviewsPage {
  data: Review[]
  /** Total number of reviews for the store (across all pages). */
  total: number
  /** Mean rating across all of the store's reviews. */
  avg_rating: number
  /** How many reviews gave each star rating, across all of the store's reviews. */
  rating_counts: {
    1: number
    2: number
    3: number
    4: number
    5: number
  }
  /** 1-based page number returned. */
  page: number
  /** Number of reviews per page. */
  page_size: number
  /** Whether more pages of reviews exist after this one. */
  has_more: boolean
}

export interface ReviewableOrder {
  order_id: string
  listing_title: string
  listing_image_url: string | null
  total: number
  delivered_at: string
}
