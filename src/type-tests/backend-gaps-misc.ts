import type { CategoryTreeNode, RecentCategory, SearchResult, StoreAuditAction, StoreAuditPage, StoreAuditParams } from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

// A search result says which market its piece is in and whether that market takes orders yet, as every listing card does.
export type ResultMarket = Assert<Equal<SearchResult['market_code'], string | null | undefined>>
export type ResultOrderable = Assert<Equal<SearchResult['market_orderable'], boolean | undefined>>

// The audit log pages by cursor and filters by member and kind.
export type AuditNext = Assert<Equal<StoreAuditPage['next_cursor'], string | null | undefined>>
export type AuditAction = Assert<Equal<StoreAuditParams['action'], string | string[] | undefined>>
export type AuditActions = Assert<Equal<StoreAuditAction, { action: string; label: string }>>

// The category picker's data.
export type TreeCount = Assert<Equal<CategoryTreeNode['subcategory_count'], number | undefined>>
export type Recent = Assert<Equal<RecentCategory['listing_count'], number>>
