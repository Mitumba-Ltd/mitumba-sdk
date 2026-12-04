import type { Audience, Category, CategoryNodeSummary, CategorySection, CategoryTreeNode } from '../types'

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

/** Query params with an audience list sent as one comma-separated value. */
export function withAudienceList<T extends { audience?: Audience | readonly Audience[] }>(params: T): Omit<T, 'audience'> & { audience?: string } {
  const { audience, ...rest } = params
  if (audience === undefined) return rest
  return { ...rest, audience: typeof audience === 'string' ? audience : audience.join(',') }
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
