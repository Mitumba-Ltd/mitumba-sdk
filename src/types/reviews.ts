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
  /** The buyer's photos, in order. */
  photos?: Array<{ url: string }>
  /** What the comment talks about. */
  topics?: ReviewTopic[]
  /** Until when the reviewer can edit or delete it (24 hours after it is sent). Absent from an older server. */
  editable_until?: string
}

/** What a review's comment talks about, read from its words: fit (fit, size) or delivery (delivery, timing). */
export type ReviewTopic = 'fit' | 'delivery'

/** Filters of a store's reviews. They combine. */
export interface ReviewListParams {
  page?: number
  /** Only reviews with this many stars. */
  rating?: 1 | 2 | 3 | 4 | 5
  /** Only reviews with photos. */
  with_photos?: boolean
  topic?: ReviewTopic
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
  /** Up to 5 photo URLs returned by `POST /listings/uploads` for the same buyer, in the order to show them. Others: `400 invalid_photo`. */
  photos?: string[]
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
  /** How many reviews each filter would show, over every visible review whatever the filters. Absent from an older server. */
  filter_counts?: { with_photos: number; fit: number; delivery: number }
  /** How many reviews the chosen filters match (`total` stays the count of all). */
  filtered_total?: number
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
  /** Until when the order can be reviewed (30 days after it was delivered). Absent from an older server. */
  review_until?: string
}

/** A change to the caller's own review: at least one field. `photos` replaces the photos (an empty list removes them). */
export interface UpdateReviewInput {
  rating?: number
  /** A blank or null comment removes it. */
  comment?: string | null
  photos?: string[]
}

/** The caller's own review, as `updateReview` and `getMyOrderReview` answer it. */
export interface OwnReview {
  id: string
  store_id: string
  buyer_id: string
  order_id: string | null
  rating: number
  comment: string | null
  created_at: string
  photos: Array<{ url: string }>
  /** The shop's reply, or null. */
  reply: { id: string; body: string; created_at: string; updated_at: string } | null
  /** Until when it can be edited or deleted. */
  editable_until: string
}

/** The caller's review of one of their orders, and where the order stands for a review. */
export interface OrderReviewState {
  order_id: string
  store_id: string
  /** The caller's review of the order, or null when there is none. */
  review: OwnReview | null
  /** Until when the order can be reviewed; null before it is delivered. */
  review_until: string | null
  /** Whether a review can be written now: delivered, inside the window and not yet reviewed. */
  reviewable: boolean
}
