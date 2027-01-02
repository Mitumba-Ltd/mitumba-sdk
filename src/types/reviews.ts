/** Did the piece match its photos. */
export type ReviewMatchedPhotos = 'yes' | 'mostly' | 'no'
/** Did the parcel arrive on time. */
export type ReviewOnTime = 'yes' | 'late'

/** The ratings and answers a review form carries besides its comment. Absent from a server that predates them. */
export interface ReviewFormAnswers {
  /** The piece's stars, 1 to 5. `null` on a review written with one `rating`. */
  piece_rating?: number | null
  /** The shop's stars, 1 to 5. The single `rating` of a review written before the form rated the shop apart. Equals `rating`. */
  shop_rating?: number
  matched_photos?: ReviewMatchedPhotos | null
  on_time?: ReviewOnTime | null
}

export interface Review extends ReviewFormAnswers {
  /** The version of the public review shape. Absent from a server that predates it. */
  version?: 1
  id: string
  /** @deprecated Not returned by the public list any more. */
  store_id?: string
  /** @deprecated Not returned by the public list any more. */
  buyer_id?: string
  /** @deprecated Not returned by the public list any more. */
  order_id?: string | null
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
  /**
   * The shop's stars, 1 to 5: what the shop's public rating counts. Send it, or `shop_rating`; both must then be equal.
   * A review with neither is refused (`400 invalid_input`).
   */
  rating?: number
  /** The piece's stars, 1 to 5. */
  piece_rating?: number
  /** The shop's stars, 1 to 5. The same thing as `rating`. */
  shop_rating?: number
  /** Did the piece match its photos. */
  matched_photos?: ReviewMatchedPhotos
  /** Did the parcel arrive on time. */
  on_time?: ReviewOnTime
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
  /** Mean shop rating across all of the store's reviews. */
  avg_rating: number
  /** Mean piece rating over the reviews that carry one, or `null` when none does. Absent from an older server. */
  avg_piece_rating?: number | null
  /** How many reviews carry a piece rating. Absent from an older server. */
  piece_rating_count?: number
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

/** Why an order can or cannot be reviewed now. */
export const REVIEW_REASONS = ['eligible', 'already_reviewed', 'not_delivered_yet', 'in_dispute', 'refunded', 'cancelled', 'store_missing', 'window_closed'] as const
export type ReviewReason = typeof REVIEW_REASONS[number]

/** An order of the caller with a shop, and why it can or cannot be reviewed. */
export interface ReviewableOrderState {
  order_id: string
  listing_title: string | null
  listing_image_url: string | null
  total: number
  /** `null` before the order is delivered. */
  delivered_at: string | null
  /** Until when the order can be reviewed; `null` before it is delivered. */
  review_until: string | null
  reason: ReviewReason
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
  /** The shop's stars. On a review that rates the shop apart this is its `shop_rating`. Not together with a different `shop_rating`. */
  rating?: number
  piece_rating?: number
  shop_rating?: number
  matched_photos?: ReviewMatchedPhotos
  on_time?: ReviewOnTime
  /** A blank or null comment removes it. */
  comment?: string | null
  photos?: string[]
}

/** The caller's own review, as `updateReview` and `getMyOrderReview` answer it. */
export interface OwnReview extends ReviewFormAnswers {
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
  /** Why it can or cannot be reviewed. Absent from a server that predates reasons. */
  reason?: ReviewReason
}
