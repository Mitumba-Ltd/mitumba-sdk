import type { AttributeFilters, AttributeInput, Audience, Category, CategoryAttribute, CategoryNodeSummary, CategorySection, CategoryTreeNode, SizeSystem } from '../types'

/** The section a category belongs to; `fashion` when the response does not say. */
export function categorySection(category: Pick<Category, 'section'>): CategorySection {
  return category.section === 'home' ? 'home' : 'fashion'
}

/** Whether listings in this category must be `new`. */
export function isNewOnlyCategory(category: Pick<Category, 'new_only'>): boolean {
  return category.new_only === true
}

/** Whether a listing condition is allowed in this category. */
export function isConditionAllowed(
  category: Pick<Category, 'new_only'>,
  condition: 'new' | 'like_new' | 'good' | 'fair',
): boolean {
  return !isNewOnlyCategory(category) || condition === 'new'
}

export interface CategoriesBySection {
  fashion: Category[]
  home: Category[]
}

/** Categories split by section, each keeping the order it was given in. */
export function categoriesBySection(categories: readonly Category[]): CategoriesBySection {
  const grouped: CategoriesBySection = { fashion: [], home: [] }
  for (const category of categories) grouped[categorySection(category)].push(category)
  return grouped
}

/** Attribute filters as the `attributes` query parameter: `brand:nike,colour:black`. */
export function attributeFilterParam(filters: AttributeFilters): string {
  return Object.entries(filters)
    .flatMap(([key, value]) => (typeof value === 'string' ? [value] : [...value]).map((slug) => `${key}:${slug}`))
    .join(',')
}

/** Query params with an audience list and attribute filters sent as one value each. */
export function withAudienceList<T extends { audience?: Audience | readonly Audience[]; attributes?: AttributeFilters }>(params: T): Omit<T, 'audience' | 'attributes'> & { audience?: string; attributes?: string } {
  const { audience, attributes, ...rest } = params
  const filters = attributes === undefined ? '' : attributeFilterParam(attributes)
  return {
    ...rest,
    ...(audience === undefined ? {} : { audience: typeof audience === 'string' ? audience : audience.join(',') }),
    ...(filters === '' ? {} : { attributes: filters }),
  }
}

// ── The category tree ──────────────────────────────────────────────────────────────────────────

/** How each audience is named to people. */
export const AUDIENCE_LABELS: Record<Audience, string> = {
  women: 'Women', men: 'Men', unisex: 'Unisex', girls: 'Girls', boys: 'Boys', baby: 'Baby', kids: 'Kids',
}

/** The audiences a seller chooses from for a fashion piece, in the order to offer them. */
export const LISTING_AUDIENCES: readonly Audience[] = ['women', 'men', 'unisex', 'girls', 'boys', 'baby']

/** The tabs a category page shows, each the audiences it gathers. */
export const AUDIENCE_TABS: ReadonlyArray<{ id: 'women' | 'men' | 'kids'; label: string; audiences: readonly Audience[] }> = [
  { id: 'women', label: 'Women', audiences: ['women', 'unisex'] },
  { id: 'men', label: 'Men', audiences: ['men', 'unisex'] },
  { id: 'kids', label: 'Kids', audiences: ['girls', 'boys', 'baby', 'kids'] },
]

/** Every node of a tree, depth first, parents before their children. */
export function flattenCategoryTree<T extends { children: T[] }>(tree: readonly T[]): T[] {
  return tree.flatMap((node) => [node, ...flattenCategoryTree(node.children)])
}

/** A node with the names above it, for a picker that lists leaves. */
export interface CategoryChoice {
  node: CategoryTreeNode
  /** Names root first, the node's own last: ['Fashion', 'Shoes', 'Sneakers']. */
  trail: string[]
}

/** The leaves a seller can list on, each with its trail, in tree order. */
export function categoryLeaves(tree: readonly CategoryTreeNode[]): CategoryChoice[] {
  const walk = (nodes: readonly CategoryTreeNode[], trail: string[]): CategoryChoice[] => nodes.flatMap((node) => {
    const here = [...trail, node.name]
    return node.children.length === 0 ? [{ node, trail: here }] : walk(node.children, here)
  })
  return walk(tree, [])
}

/**
 * Leaves whose name, or a name above them, matches every word typed: "sneak" finds Sneakers,
 * "shoes school" finds School shoes. Leaves whose own name matches come first.
 */
export function searchCategoryLeaves(tree: readonly CategoryTreeNode[], query: string): CategoryChoice[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const matches = categoryLeaves(tree).filter((choice) => {
    const text = choice.trail.join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })
  const own = (choice: CategoryChoice) => words.some((word) => choice.node.name.toLowerCase().includes(word)) ? 0 : 1
  return matches.sort((a, b) => own(a) - own(b))
}

/** A node by slug or id, with the nodes above it, root first. Null when it is not in the tree. */
export function findCategory(tree: readonly CategoryTreeNode[], key: string): { node: CategoryTreeNode; ancestors: CategoryTreeNode[] } | null {
  const walk = (nodes: readonly CategoryTreeNode[], ancestors: CategoryTreeNode[]): { node: CategoryTreeNode; ancestors: CategoryTreeNode[] } | null => {
    for (const node of nodes) {
      if (node.slug === key || node.id === key) return { node, ancestors }
      const found = walk(node.children, [...ancestors, node])
      if (found) return found
    }
    return null
  }
  return walk(tree, [])
}

/** How many of a node's pieces a tab would show. */
export function audienceTabCount(node: Pick<CategoryNodeSummary, 'audience_counts'>, tab: (typeof AUDIENCE_TABS)[number]): number {
  return tab.audiences.reduce((sum, audience) => sum + (node.audience_counts[audience] ?? 0), 0)
}

// ── Category attributes ────────────────────────────────────────────────────────────────────────

/**
 * The values to offer for an attribute. A model is offered only among the chosen brand's models,
 * found by the brand's slug or value id; with no brand chosen, none are offered (a model can still be typed).
 */
export function attributeChoices(attribute: CategoryAttribute, brand?: string | null): CategoryAttribute['values'] {
  if (attribute.depends_on !== 'brand') return attribute.values
  if (!brand) return []
  const brandId = brand.includes(':') ? brand : `brand:${brand}`
  return attribute.values.filter((value) => value.parent_value_id === brandId)
}

/** The size systems to offer for an audience. */
export function sizeSystemsFor(systems: readonly SizeSystem[], audience: Audience | null | undefined): SizeSystem[] {
  return systems.filter((system) => !audience || system.audiences === null || system.audiences.includes(audience))
}

function hasValue(value: AttributeInput | null | undefined): boolean {
  if (value === undefined || value === null) return false
  if (Array.isArray(value)) return value.length > 0
  return typeof value === 'number' ? Number.isFinite(value) : typeof value === 'string' ? value.trim() !== '' : value.value.trim() !== ''
}

/** Required attributes with no value yet, in the order the category asks for them. */
export function missingRequiredAttributes(attributes: readonly CategoryAttribute[], values: Record<string, AttributeInput | null | undefined>): CategoryAttribute[] {
  return attributes.filter((attribute) => attribute.requirement === 'required' && !hasValue(values[attribute.key]))
}
