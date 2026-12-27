/** The most tags a listing carries. */
export const MAX_LISTING_TAGS = 10
/** The longest a tag may be, in characters, after trimming. */
export const MAX_LISTING_TAG_LENGTH = 30

export type ListingTagsError = 'too_many' | 'too_long' | 'empty'

/**
 * The tags the listings API would store for these values: each trimmed, lower-cased and with runs of spaces
 * collapsed, a repeat dropped (first position wins). `error` names the first rule broken: `empty` (a tag with no
 * characters after trimming), `too_long` (over `MAX_LISTING_TAG_LENGTH`) or `too_many` (over `MAX_LISTING_TAGS`
 * distinct tags). The API refuses such a list with `400 invalid_input`; `tags` still holds the cleaned values.
 */
export function normalizeListingTags(values: readonly string[]): { tags: string[]; error?: ListingTagsError } {
  const tags: string[] = []
  let error: ListingTagsError | undefined
  for (const value of values) {
    const tag = value.trim().toLowerCase().replace(/\s+/g, ' ')
    if (tag.length === 0) { error ??= 'empty'; continue }
    if (tag.length > MAX_LISTING_TAG_LENGTH) error ??= 'too_long'
    if (!tags.includes(tag)) tags.push(tag)
  }
  if (tags.length > MAX_LISTING_TAGS) error ??= 'too_many'
  return error ? { tags, error } : { tags }
}
