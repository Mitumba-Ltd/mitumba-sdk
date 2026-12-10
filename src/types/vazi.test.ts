import { describe, expect, it } from 'vitest'

import type { VAZIOutfitDetailItem, VAZIOutfitItem } from '../index'

describe('VAZI outfit item matched colour types', () => {
  it('accepts a matched colour with its name, a colour without a photo, or neither field', () => {
    const inColour: VAZIOutfitItem = { id: 'a', title: 'Top', price: 100, imageUrl: 'https://cdn.test/a-navy.jpg', matched_colour: '#1f2a44', matched_colour_name: 'Navy' }
    const noPhoto: VAZIOutfitItem = { id: 'b', title: 'Top', price: 100, imageUrl: 'https://cdn.test/b.jpg', matched_colour: '#ffffff', matched_colour_name: null }
    const older: VAZIOutfitItem = { id: 'c', title: 'Top', price: 100, imageUrl: 'https://cdn.test/c.jpg' }
    const colour: string | null | undefined = inColour.matched_colour
    expect([colour, noPhoto.matched_colour_name, older.matched_colour]).toEqual(['#1f2a44', null, undefined])
  })

  it('types the same fields on outfit detail items', () => {
    const item: VAZIOutfitDetailItem = {
      id: 'a', title: 'Jeans', price: 1500, condition: 'good', size: null, store_name: null, store_slug: null,
      image_url: 'https://cdn.test/a-olive.jpg', matched_colour: '#556b2f', matched_colour_name: 'Olive',
    }
    const name: string | null | undefined = item.matched_colour_name
    expect(name).toBe('Olive')
  })

  it('rejects a matched colour that is not a string or null', () => {
    // @ts-expect-error matched_colour is a hex string or null
    const wrong: VAZIOutfitItem = { id: 'd', title: 'Top', price: 100, imageUrl: '', matched_colour: 1 }
    // @ts-expect-error matched_colour_name is a label or null
    const wrongName: VAZIOutfitDetailItem = { id: 'e', title: 'Top', price: 100, condition: 'good', size: null, store_name: null, store_slug: null, image_url: null, matched_colour_name: false }
    expect([wrong.id, wrongName.id]).toEqual(['d', 'e'])
  })
})
