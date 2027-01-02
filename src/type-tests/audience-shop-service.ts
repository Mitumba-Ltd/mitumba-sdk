import type { AudienceCounts, AudienceTab, FollowedStore, ListingsFeedParams, ReplyTimeBucket, SearchFacets, SearchParams, ShopDirectoryEntry, Store, StoreRating, StoreReplyTime } from '../index'

const tab: AudienceTab = 'women'
const feed: ListingsFeedParams = { for: tab, audience: 'unisex' }
const search: SearchParams = { q: 'dress', for: 'home' }
// @ts-expect-error an unknown tab
const bad: ListingsFeedParams = { for: 'toys' }
const counts: AudienceCounts = { all: 1, women: 1, men: 1, kids: 1, home: 1, bales: 1 }
// @ts-expect-error every tab has a count
const partial: AudienceCounts = { all: 1 }
const facets = null as unknown as SearchFacets
const perTab: number | undefined = facets.for?.women
// @ts-expect-error bales are not search results
const bales = facets.for?.bales

const bucket: ReplyTimeBucket = 'within_hour'
const rating: StoreRating | null | undefined = (null as unknown as Store).rating
const reply: StoreReplyTime | null | undefined = (null as unknown as FollowedStore).reply_time
const entry: string | undefined = (null as unknown as ShopDirectoryEntry).reply_time?.label.sw

export { feed, search, bad, counts, partial, perTab, bales, bucket, rating, reply, entry }
