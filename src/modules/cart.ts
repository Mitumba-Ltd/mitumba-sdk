import { APIClient } from '../client'
import type { CartItem, CartLineChange, CartLineInput, RequestOptions } from '../types'

export class CartModule {
  constructor(private readonly client: APIClient) {}

  /**
   * List items in the cart.
   */
  async list(options?: RequestOptions): Promise<{ data: CartItem[] }> {
    return this.client.get<{ data: CartItem[] }>('/listings/cart', undefined, options)
  }

  /**
   * Add a listing to the cart.
   */
  async add(listingId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.post<{ ok: true }>(`/listings/cart/${listingId}`, undefined, options)
  }

  /**
   * Add a line: one variant of a listing, at a quantity (default: the variant's minimum order).
   * Adding a variant already in the cart answers `already_in_cart` with its quantity.
   *
   * @throws {APIError} `400 variant_required` (choose the options first), `404 variant_not_found`,
   * `409 variant_unavailable`, `400 below_minimum` (with `minimum`), `400 exceeds_stock` (with `max`),
   * `409 store_away` / `store_paused`, `409 market_not_active` (the shop's market takes no orders yet; see `market_orderable`),
   * `422 market_unresolved`.
   */
  async addLine(listingId: string, line: CartLineInput, options?: RequestOptions): Promise<{ ok: true; already_in_cart: boolean; quantity: number; variant_id: string }> {
    return this.client.post<{ ok: true; already_in_cart: boolean; quantity: number; variant_id: string }>(`/listings/cart/${encodeURIComponent(listingId)}`, line, options)
  }

  /**
   * Change a line's quantity or options in place.
   *
   * @throws {APIError} `400 variant_required` (say which line), `404 not_in_cart`, and the refusals of `addLine`.
   */
  async changeLine(listingId: string, change: CartLineChange, options?: RequestOptions): Promise<{ ok: true; quantity: number; variant_id: string }> {
    return this.client.patch<{ ok: true; quantity: number; variant_id: string }>(`/listings/cart/${encodeURIComponent(listingId)}`, change, options)
  }

  /** Remove one line of a listing, by its variant. */
  async removeLine(listingId: string, variantId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/cart/${encodeURIComponent(listingId)}?variant_id=${encodeURIComponent(variantId)}`, undefined, options)
  }

  /**
   * Remove a listing from the cart: every line of it.
   */
  async remove(listingId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/cart/${listingId}`, undefined, options)
  }

  /**
   * Update the quantity of a cart item.
   */
  async updateQuantity(listingId: string, quantity: number, options?: RequestOptions): Promise<{ ok: true; quantity: number }> {
    return this.client.patch<{ ok: true; quantity: number }>(`/listings/cart/${listingId}`, { quantity }, options)
  }

  /**
   * Checkout the cart — creates orders grouped by store and clears the cart.
   * @deprecated Use `sdk.checkouts.create`: checkout needs an address, an idempotency key and a
   * delivery quote per shop, and returns the checkout with its totals.
   */
  async checkout(options?: RequestOptions): Promise<{ order_ids: string[]; count: number }> {
    return this.client.post<{ order_ids: string[]; count: number }>('/orders/checkout', undefined, options)
  }
}
