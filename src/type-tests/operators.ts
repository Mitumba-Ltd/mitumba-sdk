import type {
  AdminCategorySuggestion, AdminIdentityCheck, AdminListingItem, AdminVaziOutfit, CategorySuggestion, CategorySuggestionStatus, CreateCategoryInput, DecideCategorySuggestionInput,
  ModerationListing, OrderItem, SearchRankingWeights, SearchReport, SearchSynonym, ServiceUpdateInput, SuggestCategoryInput,
} from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

export type Status = Assert<Equal<CategorySuggestionStatus, 'pending' | 'added' | 'existing' | 'declined'>>
export type SuggestionCategory = Assert<Equal<CategorySuggestion['category_id'], string | null>>
export type SuggestionParentPath = Assert<Equal<AdminCategorySuggestion['parent_path'], string[]>>
export type SuggestionIsOne = Assert<AdminCategorySuggestion extends CategorySuggestion ? true : false>
export type SuggestParent = Assert<Equal<SuggestCategoryInput['parent_id'], string | null | undefined>>

// `added` carries the category to create; `existing` an id; `declined` neither.
export type AddedCategory = Assert<Equal<Extract<DecideCategorySuggestionInput, { outcome: 'added' }>['category'], CreateCategoryInput>>
export type ExistingId = Assert<Equal<Extract<DecideCategorySuggestionInput, { outcome: 'existing' }>['category_id'], string>>
export type DeclinedHasNoCategory = Assert<'category' extends keyof Extract<DecideCategorySuggestionInput, { outcome: 'declined' }> ? false : true>

export type ModerationPhoto = Assert<Equal<ModerationListing['options'][number]['values'][number]['image_url'], string | null>>
export type ModerationChoice = Assert<Equal<ModerationListing['options'][number]['values'][number]['sellers_choice'], boolean>>
export type ModerationVariantStock = Assert<Equal<ModerationListing['variants'][number]['stock'], number>>

export type SentNote = Assert<Equal<OrderItem['sent_note'], string | null>>
export type ItemChoice = Assert<Equal<OrderItem['sellers_choice'], boolean | undefined>>

export type Synonym = Assert<Equal<keyof SearchSynonym, 'term' | 'canonical' | 'created_at'>>
export type Weights = Assert<Equal<keyof SearchRankingWeights, 'relevance' | 'trust' | 'freshness' | 'stock' | 'photos' | 'conversion'>>
export type ReportZero = Assert<Equal<SearchReport['zero_result_queries'][number]['searches'], number>>

// Admin reads name the currency of their whole-unit amounts.
export type ModerationCurrency = Assert<Equal<ModerationListing['currency_code'], string | null>>
export type ListingItemCurrency = Assert<Equal<AdminListingItem['currency_code'], string | null>>
export type VaziOutfitCurrency = Assert<Equal<AdminVaziOutfit['currency_code'], string | null>>

// A payout name check names its source by id and, for an operator, by the market's own label.
export type NameCheckSourceOpen = Assert<Equal<NonNullable<AdminIdentityCheck['name_check']>['source'], string>>
export type NameCheckSourceLabel = Assert<Equal<NonNullable<AdminIdentityCheck['name_check']>['source_label'], string | null | undefined>>
// A county service update names the market of its region.
export type ServiceUpdateMarket = Assert<Equal<ServiceUpdateInput['market_code'], string | undefined>>
