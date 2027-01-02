import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import { CATEGORY_MENU_SECTION_IDS, CATEGORY_MENU_SECTION_DESCRIPTIONS, CATEGORY_MENU_SECTION_LABELS, type CategoryTreeNode } from '../types'
import { AdminModule } from './admin'
import { ListingsModule } from './listings'
import { SearchModule } from './search'
import {
  AUDIENCE_LABELS, AUDIENCE_TABS, LISTING_AUDIENCES, audienceTabCount, categoryLeaves, findCategory, flattenCategoryTree,
  searchCategoryLeaves,
} from './categories'

const node = (id: string, name: string, children: CategoryTreeNode[] = [], over: Partial<CategoryTreeNode> = {}): CategoryTreeNode => ({
  id, name, slug: id, section: 'fashion', new_only: false, parent_id: null, path: `/${id}/`, depth: 1, position: 0,
  status: 'active', image_url: null, listing_count: 0, audience_counts: {}, children, ...over,
})

describe('default_package_size', () => {
  it('is an optional PackageSize on each node', () => {
    const sized = node('shoes', 'Shoes', [], { default_package_size: 'medium' })
    expect(sized.default_package_size).toBe('medium')
    expect(node('tops', 'Tops').default_package_size).toBeUndefined()
  })
})

const TREE: CategoryTreeNode[] = [
  node('fashion', 'Fashion', [
    node('shoes', 'Shoes', [node('sneakers', 'Sneakers'), node('school-shoes', 'School shoes')]),
    node('kids', 'Kids', [node('school-uniforms', 'School uniforms')]),
  ]),
  node('home', 'Home', [node('towels', 'Towels', [node('bath-towels', 'Bath')])], { section: 'home' }),
]

describe('category tree helpers', () => {
  it('flattens a tree depth first', () => {
    expect(flattenCategoryTree(TREE).map((n) => n.id)).toEqual(['fashion', 'shoes', 'sneakers', 'school-shoes', 'kids', 'school-uniforms', 'home', 'towels', 'bath-towels'])
  })

  it('lists leaves with their trails', () => {
    expect(categoryLeaves(TREE).map((c) => c.trail.join(' > '))).toEqual([
      'Fashion > Shoes > Sneakers', 'Fashion > Shoes > School shoes', 'Fashion > Kids > School uniforms', 'Home > Towels > Bath',
    ])
  })

  it('finds leaves by every word typed, own-name matches first', () => {
    expect(searchCategoryLeaves(TREE, 'sneak').map((c) => c.node.id)).toEqual(['sneakers'])
    expect(searchCategoryLeaves(TREE, 'school').map((c) => c.node.id)).toEqual(['school-shoes', 'school-uniforms'])
    expect(searchCategoryLeaves(TREE, 'shoes school').map((c) => c.node.id)).toEqual(['school-shoes'])
    // "towels" names only the parent: Bath is still found, after any own-name match.
    expect(searchCategoryLeaves(TREE, 'towels').map((c) => c.node.id)).toEqual(['bath-towels'])
    expect(searchCategoryLeaves(TREE, '   ')).toEqual([])
  })

  it('finds a node by slug or id with its ancestors', () => {
    const found = findCategory(TREE, 'sneakers')!
    expect(found.node.name).toBe('Sneakers')
    expect(found.ancestors.map((n) => n.id)).toEqual(['fashion', 'shoes'])
    expect(findCategory(TREE, 'nothing')).toBeNull()
  })

  it('names audiences and counts tabs', () => {
    expect(AUDIENCE_LABELS.kids).toBe('Kids')
    expect(LISTING_AUDIENCES).not.toContain('kids')
    const counts = { audience_counts: { women: 2, unisex: 1, girls: 3, baby: 1 } }
    expect(AUDIENCE_TABS.map((tab) => audienceTabCount(counts, tab))).toEqual([3, 1, 4])
  })
})

describe('ListingsModule category tree', () => {
  let client: APIClient
  beforeEach(() => { client = new APIClient({ baseUrl: 'https://api.mitumba.test' }) })

  it('reads the tree and unwraps it', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: TREE })
    expect(await new ListingsModule(client).getCategoryTree()).toBe(TREE)
    expect(client.get).toHaveBeenCalledWith('/listings/categories/tree', undefined, undefined)
  })

  it('reads the menu sections and unwraps them', async () => {
    const menu = { sections: [], featured: [] }
    vi.spyOn(client, 'get').mockResolvedValue({ data: menu })
    expect(await new ListingsModule(client).getCategoryMenu()).toBe(menu)
    expect(client.get).toHaveBeenCalledWith('/listings/categories/menu', undefined, undefined)
    for (const id of CATEGORY_MENU_SECTION_IDS) expect(CATEGORY_MENU_SECTION_LABELS[id].en && CATEGORY_MENU_SECTION_LABELS[id].sw).toBeTruthy()
    for (const id of CATEGORY_MENU_SECTION_IDS) expect(CATEGORY_MENU_SECTION_DESCRIPTIONS[id].en && CATEGORY_MENU_SECTION_DESCRIPTIONS[id].sw).toBeTruthy()
  })

  it('reads one category page by slug', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ id: 'school shoes' })
    await new ListingsModule(client).getCategory('school shoes')
    expect(client.get).toHaveBeenCalledWith('/listings/categories/school%20shoes', undefined, undefined)
  })
})

describe('audience lists in feed and search', () => {
  it('sends several audiences as one comma-separated value, and one as it is', async () => {
    const client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    vi.spyOn(client, 'get').mockResolvedValue({ data: [] })
    await new ListingsModule(client).getFeed({ category_id: 'shoes', audience: ['women', 'unisex'] })
    expect(client.get).toHaveBeenLastCalledWith('/listings/feed', { category_id: 'shoes', audience: 'women,unisex' }, undefined)
    await new ListingsModule(client).getFeed({ audience: 'men' })
    expect(client.get).toHaveBeenLastCalledWith('/listings/feed', { audience: 'men' }, undefined)
    await new ListingsModule(client).getFeed({ page: 2 })
    expect(client.get).toHaveBeenLastCalledWith('/listings/feed', { page: 2 }, undefined)
    await new SearchModule(client).query({ q: 'air force', audience: ['girls', 'boys'] })
    expect(client.get).toHaveBeenLastCalledWith('/search', { q: 'air force', audience: 'girls,boys' }, undefined)
  })
})

describe('AdminModule category tree', () => {
  let client: APIClient
  let admin: AdminModule
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    admin = new AdminModule(client)
  })

  it('reads the console tree', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: TREE })
    expect(await admin.getCategoryTree()).toBe(TREE)
    expect(client.get).toHaveBeenCalledWith('/admin/categories', undefined, undefined)
  })

  it('creates, updates, moves, retires and restores', async () => {
    vi.spyOn(client, 'post').mockResolvedValue({})
    vi.spyOn(client, 'patch').mockResolvedValue({})
    await admin.createCategory({ parent_id: 'sneakers', name: 'High tops' })
    expect(client.post).toHaveBeenLastCalledWith('/admin/categories', { parent_id: 'sneakers', name: 'High tops' }, undefined)
    await admin.updateCategory('high tops', { name: 'Hi-tops' })
    expect(client.patch).toHaveBeenLastCalledWith('/admin/categories/high%20tops', { name: 'Hi-tops' }, undefined)
    await admin.moveCategory('high-tops', { parent_id: 'boots' })
    expect(client.post).toHaveBeenLastCalledWith('/admin/categories/high-tops/move', { parent_id: 'boots' }, undefined)
    await admin.retireCategory('high-tops')
    expect(client.post).toHaveBeenLastCalledWith('/admin/categories/high-tops/retire', undefined, undefined)
    await admin.restoreCategory('high-tops')
    expect(client.post).toHaveBeenLastCalledWith('/admin/categories/high-tops/restore', undefined, undefined)
  })
})
