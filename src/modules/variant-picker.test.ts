import { describe, expect, it } from 'vitest'
import type { ListingOption, ListingVariant } from '../types'
import {
  firstUnchosenOption, initialSelection, linkSlug, selectionFromParams, selectionToParams, valueState, variantForSelection,
} from './variant-picker'

const value = (id: string, label: string) => ({ id, label, value_id: null, hex: null, sellers_choice: false, image_url: null })
const colour: ListingOption = { id: 'c', position: 1, label: 'Colour', attribute_id: 'colour', size_system_id: null, values: [value('black', 'Black'), value('navy', 'Navy Blue'), value('red', 'Red')] }
const size: ListingOption = { id: 's', position: 2, label: 'Size', attribute_id: null, size_system_id: 'eu-shoes', values: [value('41', '41'), value('42', '42')] }
const variant = (id: string, values: string[], over: Partial<ListingVariant> = {}): ListingVariant =>
  ({ id, values, price: 500, available: 3, min_order: 1, status: 'on_sale', package_size: null, ...over })
const listing = {
  // Out of order on purpose: options are read by position.
  options: [size, colour],
  variants: [
    variant('b41', ['black', '41']),
    variant('b42', ['black', '42'], { available: 0 }),
    variant('n41', ['navy', '41'], { available: 1, min_order: 2 }),
    variant('n42', ['navy', '42'], { status: 'not_offered' }),
    variant('r42', ['red', '42']),
  ],
}

describe('variantForSelection', () => {
  it('finds the variant once every option is chosen', () => {
    expect(variantForSelection(listing, { c: 'black', s: '42' })?.id).toBe('b42')
    expect(variantForSelection(listing, { c: 'black' })).toBeNull()
    expect(variantForSelection(listing, { c: 'red', s: '41' })).toBeNull()
  })

  it('is the one variant of a listing without options', () => {
    expect(variantForSelection({ variants: [variant('only', [])] }, {})?.id).toBe('only')
    expect(variantForSelection({}, {})).toBeNull()
  })
})

describe('valueState', () => {
  it('reads each value against the other choices', () => {
    expect(valueState(listing, {}, 'c', 'black')).toBe('available')
    expect(valueState(listing, { s: '42' }, 'c', 'black')).toBe('sold_out')
    // Navy 41 has one unit and a minimum of two; navy 42 is not offered.
    expect(valueState(listing, { s: '41' }, 'c', 'navy')).toBe('sold_out')
    expect(valueState(listing, { s: '42' }, 'c', 'navy')).toBe('not_available')
    expect(valueState(listing, { s: '41' }, 'c', 'red')).toBe('not_available')
    // Its own option's choice does not count against a value.
    expect(valueState(listing, { c: 'black', s: '42' }, 's', '41')).toBe('available')
  })
})

describe('choices and links', () => {
  it('starts with single-value options chosen, and points at the first option still open', () => {
    const one = { ...listing, options: [colour, { ...size, values: [value('42', '42')] }] }
    expect(initialSelection(one)).toEqual({ s: '42' })
    expect(firstUnchosenOption(one, { s: '42' })?.label).toBe('Colour')
    expect(firstUnchosenOption(one, { s: '42', c: 'red' })).toBeNull()
  })

  it('reads and writes link choices by label', () => {
    expect(linkSlug('  Navy Blue! ')).toBe('navy-blue')
    expect(linkSlug('Crème')).toBe('creme')
    expect(selectionFromParams(listing, { Colour: 'navy-blue', size: '42', fit: 'slim', other: undefined })).toEqual({ c: 'navy', s: '42' })
    expect(selectionFromParams(listing, { colour: 'purple' })).toEqual({})
    expect(selectionToParams(listing, { c: 'navy', s: '42' })).toEqual({ colour: 'navy-blue', size: '42' })
    expect(selectionToParams(listing, { c: 'gone' })).toEqual({})
    expect(selectionToParams({}, {})).toEqual({})
  })
})
