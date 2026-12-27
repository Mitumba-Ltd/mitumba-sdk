import { describe, expect, it } from 'vitest'
import { MAX_LISTING_TAGS, MAX_LISTING_TAG_LENGTH, normalizeListingTags } from './listing-tags'
import * as entry from './index'

describe('normalizeListingTags', () => {
  it('trims, lower-cases, collapses spaces and keeps a repeat once, in the order typed', () => {
    expect(normalizeListingTags(['  Vintage ', 'DENIM', 'vintage', 'Y2K   Style'])).toEqual({ tags: ['vintage', 'denim', 'y2k style'] })
    expect(normalizeListingTags([])).toEqual({ tags: [] })
  })

  it('reports the first rule broken and still returns the cleaned tags', () => {
    expect(normalizeListingTags(['a', '   ', 'b'])).toEqual({ tags: ['a', 'b'], error: 'empty' })
    expect(normalizeListingTags(['x'.repeat(MAX_LISTING_TAG_LENGTH + 1)])).toMatchObject({ error: 'too_long' })
    expect(normalizeListingTags(['x'.repeat(MAX_LISTING_TAG_LENGTH)])).toEqual({ tags: ['x'.repeat(30)] })
    const eleven = Array.from({ length: MAX_LISTING_TAGS + 1 }, (_, i) => `t${i}`)
    expect(normalizeListingTags(eleven)).toMatchObject({ error: 'too_many' })
    expect(normalizeListingTags(eleven.slice(0, MAX_LISTING_TAGS))).toEqual({ tags: eleven.slice(0, MAX_LISTING_TAGS) })
  })

  it('counts a tag typed in two cases once toward the limit', () => {
    const values = [...Array.from({ length: MAX_LISTING_TAGS }, (_, i) => `t${i}`), 'T0']
    expect(normalizeListingTags(values).error).toBeUndefined()
  })

  it('is exported from the package entry', () => {
    expect(entry.normalizeListingTags).toBe(normalizeListingTags)
    expect([entry.MAX_LISTING_TAGS, entry.MAX_LISTING_TAG_LENGTH]).toEqual([10, 30])
  })
})
