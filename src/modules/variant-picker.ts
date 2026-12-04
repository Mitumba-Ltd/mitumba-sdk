import type { ListingOption, ListingVariant } from '../types'

/** A listing's options and variants, as `listings.getById` returns them. */
export interface PickableListing {
  options?: ListingOption[]
  variants?: ListingVariant[]
}

/** The chosen value id for each option, by option id. */
export type VariantSelection = Readonly<Record<string, string>>

/**
 * How a value reads with the other choices made:
 * - `available`: a variant with it is on sale and has units;
 * - `sold_out`: a variant with it is on sale but has no units left (it can still be chosen, to see it);
 * - `not_available`: no variant on sale combines it with the other choices.
 */
export type ValueState = 'available' | 'sold_out' | 'not_available'

const optionsOf = (listing: PickableListing) => [...(listing.options ?? [])].sort((a, b) => a.position - b.position)

/** A label as it appears in a link: lower case, words joined by `-` ("Navy Blue" reads `navy-blue`). */
export function linkSlug(text: string): string {
  const slug = text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  // Trimmed by hand: an anchored /-+$/ is slow on long runs of dashes.
  let start = 0
  let end = slug.length
  while (start < end && slug[start] === '-') start += 1
  while (end > start && slug[end - 1] === '-') end -= 1
  return slug.slice(start, end)
}

function matches(variant: ListingVariant, options: readonly ListingOption[], selection: VariantSelection, skip?: string): boolean {
  return options.every((option, index) => option.id === skip || selection[option.id] === undefined || variant.values[index] === selection[option.id])
}

/** The variant of the choices, once every option has one; `null` until then or when none matches. */
export function variantForSelection(listing: PickableListing, selection: VariantSelection): ListingVariant | null {
  const options = optionsOf(listing)
  const variants = listing.variants ?? []
  if (options.length === 0) return variants[0] ?? null
  if (options.some((option) => selection[option.id] === undefined)) return null
  return variants.find((variant) => matches(variant, options, selection)) ?? null
}

/** How one value of an option reads with the other choices (see {@link ValueState}). */
export function valueState(listing: PickableListing, selection: VariantSelection, optionId: string, valueId: string): ValueState {
  const options = optionsOf(listing)
  const index = options.findIndex((option) => option.id === optionId)
  const candidates = (listing.variants ?? []).filter((variant) =>
    variant.status === 'on_sale' && variant.values[index] === valueId && matches(variant, options, selection, optionId))
  if (candidates.length === 0) return 'not_available'
  return candidates.some((variant) => variant.available >= variant.min_order) ? 'available' : 'sold_out'
}

/** The choices a page starts with: an option with a single value is chosen already. */
export function initialSelection(listing: PickableListing): Record<string, string> {
  return Object.fromEntries(optionsOf(listing).flatMap((option) => (option.values.length === 1 ? [[option.id, option.values[0]!.id]] : [])))
}

/** The first option still to choose, to point the buyer at it; `null` when every option is chosen. */
export function firstUnchosenOption(listing: PickableListing, selection: VariantSelection): ListingOption | null {
  return optionsOf(listing).find((option) => selection[option.id] === undefined) ?? null
}

/**
 * The choices a link names, `?colour=black&size=42`: each key is an option's label and each value a
 * value's label, as {@link linkSlug} writes them. Unknown keys and values are ignored, and options
 * with one value are chosen as {@link initialSelection} does.
 */
export function selectionFromParams(listing: PickableListing, params: Readonly<Record<string, string | undefined>>): Record<string, string> {
  const selection = initialSelection(listing)
  const wanted = new Map(Object.entries(params).flatMap(([key, value]) => (value === undefined ? [] : [[linkSlug(key), linkSlug(value)]])))
  for (const option of optionsOf(listing)) {
    const slug = wanted.get(linkSlug(option.label))
    const value = slug === undefined ? undefined : option.values.find((candidate) => linkSlug(candidate.label) === slug)
    if (value) selection[option.id] = value.id
  }
  return selection
}

/** The link parameters for the choices, e.g. `{ colour: 'black', size: '42' }`, in option order. */
export function selectionToParams(listing: PickableListing, selection: VariantSelection): Record<string, string> {
  return Object.fromEntries(optionsOf(listing).flatMap((option) => {
    const value = option.values.find((candidate) => candidate.id === selection[option.id])
    return value ? [[linkSlug(option.label), linkSlug(value.label)]] : []
  }))
}
