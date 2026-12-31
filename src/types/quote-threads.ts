// Restock quote threads: one private thread per quote request and wholesale store, between the buyer who asked and that store.

export type QuoteThreadKind = 'quote' | 'bale_order'
export type QuoteThreadMessageKind = 'text' | 'quote_card' | 'system'
export type QuoteThreadAuthorSide = 'buyer' | 'store'

/** What a system line in a quote thread says happened. Open: treat an unknown type as a plain line. */
export type QuoteThreadEventType =
  | 'quote.sent'
  | 'quote.replaced'
  | 'quote.declined'
  | 'quote.expired'
  | 'request.cancelled'
  | 'request.expired'
  | 'request.closed'
  | 'thread.linked'
  | 'counter.offered'
  | 'counter.accepted'
  | 'counter.declined'
  | 'counter.expired'
  | (string & {})

/** A quote as its card shows it, with the state it is in now (a live quote past its time reads as expired). */
export interface QuoteThreadQuote {
  id: string
  bale_id: string
  bale_title: string
  qty: number
  /** Per bale, in the market's currency units (the unit of a listing's price). */
  unit_price: number
  total_price: number
  fulfilment: 'pickup' | 'courier' | 'both'
  note: string | null
  /** ISO 8601. */
  valid_until: string
  status: 'live' | 'accepted' | 'replaced' | 'superseded' | 'expired'
}

/** The bale a message is about. */
export interface QuoteThreadBale {
  id: string
  title: string
  image_url: string | null
}

export interface QuoteThreadMessage {
  id: string
  thread_id: string
  sequence: number
  author_side: QuoteThreadAuthorSide
  /** The shop's name for the buyer, the wholesale store's name for the store. */
  author_name: string
  kind: QuoteThreadMessageKind
  /** A plain line; amounts and dates of a system line are in `event_payload`. */
  body: string
  reply_to: { message_id: string; author_name: string; excerpt: string } | null
  client_message_id: string | null
  created_at: string
  /** The quote a `quote_card` (or a line about a quote) is about. */
  quote_id: string | null
  /** The quote card, for a message with a `quote_id` that the thread's store sent. */
  quote: QuoteThreadQuote | null
  bale_id: string | null
  bale: QuoteThreadBale | null
  /** For a system line: what happened. Null on a person's message. */
  event_type: QuoteThreadEventType | null
  /** For a system line: the facts (amounts, dates, a decline's note, the order's thread). */
  event_payload: Record<string, unknown> | null
  /**
   * On a `counter.*` line: the counter-offer as it stands now, so the card knows whether it can still be answered. Absent
   * from a server older than counter-offers.
   */
  counter?: BaleQuoteCounterCard | null
}

/** A counter-offer as a thread line shows it (`QuoteThreadMessage.counter`). */
export interface BaleQuoteCounterCard {
  id: string
  side: 'buyer' | 'store'
  quote_id: string
  /** Per bale, in the market's currency units (the unit of a listing's price). */
  unit_price: number
  total_price: number
  note: string | null
  status: BaleQuoteCounterStatus
  expires_at: string
  /** The live quote an accepted counter became. */
  result_quote_id: string | null
}

/**
 * Where a counter-offer stands. `countered`: the wholesaler answered the buyer's with its own. `expired`: its 24 hours
 * passed. `closed`: its quote is no longer live or the request ended, so nobody can answer it.
 */
export type BaleQuoteCounterStatus = 'open' | 'accepted' | 'declined' | 'countered' | 'expired' | 'closed'

export interface QuoteThread {
  id: string
  conversation_id: string
  /** `quote` is the request's thread; `bale_order` is the thread of the order placed from a chosen quote. */
  kind: QuoteThreadKind
  request: {
    id: string
    /** "3 bales of Ladies' tops". */
    summary: string
    state: 'open' | 'accepted' | 'cancelled' | 'expired'
    qty_bales: number
    /** YYYY-MM-DD. */
    needed_by: string
    expires_at: string
    destination_county: string
  }
  store: { id: string; name: string; slug: string; logo_url: string | null }
  /** The store sees the buyer as a shop name and a county only. */
  buyer: { display_name: string; county: string }
  /** The store's standing on the request. `closed` makes the thread read-only. */
  target_status: 'pending' | 'quoted' | 'declined' | 'closed'
  status: 'open' | 'resolved'
  last_message: { id: string; sequence: number; kind: QuoteThreadMessageKind; author_side: QuoteThreadAuthorSide; created_at: string; preview: string } | null
  unread_count: number
  last_activity_at: string
  created_at: string
  updated_at: string
}

export interface QuoteThreadPage {
  items: QuoteThread[]
  next_cursor: string | null
  has_more: boolean
  /** Unread messages across all the caller's quote threads. */
  unread_total: number
  counts: { all: number; unread: number; quotes: number }
}

export interface QuoteThreadTimelinePage {
  items: QuoteThreadMessage[]
  older_cursor: string | null
  newer_cursor: string | null
  has_older: boolean
  has_newer: boolean
}

/** Which side is reading: the buyer (default), or one wholesale store the caller answers for. */
export interface QuoteThreadSide {
  wholesale_store_id?: string
}

export interface ListQuoteThreadsParams extends QuoteThreadSide {
  filter?: 'all' | 'unread'
  /** Only the threads of one request. */
  request_id?: string
  /** Text in the request summary, the store's name or the buyer's shop name. At most 64 characters. */
  q?: string
  limit?: number
  cursor?: string
}

export interface ListQuoteThreadMessagesParams extends QuoteThreadSide {
  limit?: number
  /** A cursor from `older_cursor`. */
  before?: string
  /** A cursor from `newer_cursor`. */
  after?: string
}

export interface SendQuoteThreadMessageInput extends QuoteThreadSide {
  /** 1 to 2,000 characters. Phone numbers and payment details are masked, as in every thread. */
  body: string
  reply_to_message_id?: string
  /** Ask about one of the store's bales: the message carries its card. */
  bale_id?: string
}

export interface SendQuoteThreadMessageResult {
  message: QuoteThreadMessage
  deduplicated: boolean
  policy: { body_modified: boolean; notices: string[] }
}

export interface QuoteThreadReadCursor {
  thread_id: string
  last_read_item_id: string
  last_read_sequence: number
  changed: boolean
  updated_at: string
}

/** One line of a request's history, for the buyer. */
export interface BaleQuoteRequestEvent {
  id: string
  type: QuoteThreadEventType
  store: { id: string; name: string }
  /** ISO 8601. */
  at: string
  by: QuoteThreadAuthorSide
  payload: Record<string, unknown> | null
}

/** The buyer's restock quote threads in numbers, for the Restock row of the Inbox. */
export interface RestockCounts {
  threads: number
  unread_threads: number
  unread_messages: number
}
