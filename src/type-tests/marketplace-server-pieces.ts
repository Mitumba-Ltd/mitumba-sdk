import type { CategoryMenuItem, CategoryMenuSection, CrossBorderGroup, Notification, SearchSuggestion, Store, WholesalerList } from '../index'

const image: string | null | undefined = (null as unknown as Notification).image
const lines: number = (null as unknown as CrossBorderGroup).lines[0]!.buyer.minor_units
const sellerLine: string = (null as unknown as CrossBorderGroup).lines[0]!.seller.currency
const shopRating: number | undefined = (null as unknown as SearchSuggestion).rating?.average
const shopReply: string | undefined = (null as unknown as SearchSuggestion).reply_time?.label.sw
const pieces: number | undefined = (null as unknown as Store).listing_count
const sectionLine: string = (null as unknown as CategoryMenuSection).description.sw
const itemLine: string | undefined = (null as unknown as CategoryMenuItem).description?.en
const total: number = (null as unknown as WholesalerList).total
const firstSlug: string = (null as unknown as WholesalerList).data[0]!.slug

export { image, lines, sellerLine, shopRating, shopReply, pieces, sectionLine, itemLine, total, firstSlug }
