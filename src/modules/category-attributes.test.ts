import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import type { CategoryAttribute, SizeSystem } from '../types'
import { AdminModule } from './admin'
import { attributeChoices, attributeFilterParam, missingRequiredAttributes, sizeSystemsFor, withAudienceList } from './categories'
import { ListingsModule } from './listings'
import { SearchModule } from './search'

const attribute = (over: Partial<CategoryAttribute>): CategoryAttribute => ({
  key: 'brand', label: 'Brand', type: 'single', unit: null, filterable: true, can_be_option: false, depends_on: null,
  requirement: 'optional', reason: null, values: [], ...over,
})

const MODEL = attribute({
  key: 'model', label: 'Model', depends_on: 'brand',
  values: [
    { id: 'model:nike-dunk', slug: 'nike-dunk', label: 'Dunk', hex: null, parent_value_id: 'brand:nike' },
    { id: 'model:adidas-samba', slug: 'adidas-samba', label: 'Samba', hex: null, parent_value_id: 'brand:adidas' },
  ],
})

describe('attribute helpers', () => {
  it('offers models only for the chosen brand', () => {
    expect(attributeChoices(MODEL, 'nike').map((v) => v.label)).toEqual(['Dunk'])
    expect(attributeChoices(MODEL, 'brand:adidas').map((v) => v.label)).toEqual(['Samba'])
    expect(attributeChoices(MODEL, null)).toEqual([])
    const colour = attribute({ key: 'colour', values: [{ id: 'colour:black', slug: 'black', label: 'Black', hex: '#1A1A18', parent_value_id: null }] })
    expect(attributeChoices(colour)).toHaveLength(1)
  })

  it('offers size systems for an audience', () => {
    const systems: SizeSystem[] = [
      { id: 'eu-shoes', label: 'Shoe size (EU)', short_label: 'EU', audiences: ['women', 'men', 'unisex'], values: ['42'] },
      { id: 'kids-shoes-eu', label: 'Kids shoe size (EU)', short_label: 'EU', audiences: ['girls', 'boys', 'baby', 'kids'], values: ['30'] },
      { id: 'one-size', label: 'One size', short_label: 'Size', audiences: null, values: ['One size'] },
    ]
    expect(sizeSystemsFor(systems, 'men').map((s) => s.id)).toEqual(['eu-shoes', 'one-size'])
    expect(sizeSystemsFor(systems, 'girls').map((s) => s.id)).toEqual(['kids-shoes-eu', 'one-size'])
    expect(sizeSystemsFor(systems, null)).toHaveLength(3)
  })

  it('lists required attributes still empty', () => {
    const attributes = [
      attribute({ key: 'brand', requirement: 'required' }),
      attribute({ key: 'length_m', type: 'number', requirement: 'required' }),
      attribute({ key: 'colour', type: 'multi', requirement: 'required' }),
      attribute({ key: 'note', type: 'text', requirement: 'required' }),
      attribute({ key: 'pattern', requirement: 'optional' }),
    ]
    expect(missingRequiredAttributes(attributes, {}).map((a) => a.key)).toEqual(['brand', 'length_m', 'colour', 'note'])
    expect(missingRequiredAttributes(attributes, { brand: 'nike', length_m: 6, colour: [{ value: 'maroon', label: 'Wine' }], note: 'x' })).toEqual([])
    expect(missingRequiredAttributes(attributes, { brand: '  ', length_m: Number.NaN, colour: [], note: { value: ' ' } }).map((a) => a.key)).toEqual(['brand', 'length_m', 'colour', 'note'])
  })

  it('writes attribute filters as one parameter', () => {
    expect(attributeFilterParam({ brand: 'nike', colour: ['black', 'white'] })).toBe('brand:nike,colour:black,colour:white')
    expect(withAudienceList({ page: 1, attributes: {} })).toEqual({ page: 1 })
    expect(withAudienceList({ page: 1, attributes: { brand: 'nike' }, audience: ['men'] })).toEqual({ page: 1, attributes: 'brand:nike', audience: 'men' })
  })
})

describe('ListingsModule and SearchModule with attributes', () => {
  let client: APIClient
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    vi.spyOn(client, 'get').mockResolvedValue({ data: [] })
  })

  it('reads what a category asks for, with or without an audience', async () => {
    const listings = new ListingsModule(client)
    await listings.getCategoryAttributes('sneakers')
    expect(client.get).toHaveBeenLastCalledWith('/listings/categories/sneakers/attributes', undefined, undefined)
    await listings.getCategoryAttributes('school shoes', { audience: 'girls' })
    expect(client.get).toHaveBeenLastCalledWith('/listings/categories/school%20shoes/attributes', { audience: 'girls' }, undefined)
  })

  it('sends attribute filters with the feed and search', async () => {
    await new ListingsModule(client).getFeed({ attributes: { brand: 'nike' } })
    expect(client.get).toHaveBeenLastCalledWith('/listings/feed', { attributes: 'brand:nike' }, undefined)
    await new SearchModule(client).query({ q: 'sneakers', attributes: { colour: ['black'] } })
    expect(client.get).toHaveBeenLastCalledWith('/search', { q: 'sneakers', attributes: 'colour:black' }, undefined)
  })
})

describe('AdminModule attributes', () => {
  let client: APIClient
  let admin: AdminModule
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    admin = new AdminModule(client)
    for (const verb of ['get', 'post', 'patch', 'put', 'delete'] as const) vi.spyOn(client, verb).mockResolvedValue({})
  })

  it('calls each console route', async () => {
    await admin.getAttributeCatalogue()
    expect(client.get).toHaveBeenLastCalledWith('/admin/attributes', undefined, undefined)
    await admin.getTypedAttributeValues('brand')
    expect(client.get).toHaveBeenLastCalledWith('/admin/attributes/brand/typed', undefined, undefined)
    await admin.createAttribute({ id: 'neckline', label: 'Neckline', type: 'single' })
    expect(client.post).toHaveBeenLastCalledWith('/admin/attributes', { id: 'neckline', label: 'Neckline', type: 'single' }, undefined)
    await admin.addAttributeValue('brand', { label: 'Kiatu Bora' })
    expect(client.post).toHaveBeenLastCalledWith('/admin/attributes/brand/values', { label: 'Kiatu Bora' }, undefined)
    await admin.updateAttributeValue('colour:green', { hex: '#2E8B4A' })
    expect(client.patch).toHaveBeenLastCalledWith('/admin/attribute-values/colour%3Agreen', { hex: '#2E8B4A' }, undefined)
    await admin.setCategoryAttribute('heels', 'brand', { requirement: 'required' })
    expect(client.put).toHaveBeenLastCalledWith('/admin/categories/heels/attributes/brand', { requirement: 'required' }, undefined)
    await admin.removeCategoryAttribute('heels', 'brand')
    expect(client.delete).toHaveBeenLastCalledWith('/admin/categories/heels/attributes/brand', undefined, undefined)
    await admin.addSize('letters', { value: '5XL' })
    expect(client.post).toHaveBeenLastCalledWith('/admin/size-systems/letters/sizes', { value: '5XL' }, undefined)
  })
})
