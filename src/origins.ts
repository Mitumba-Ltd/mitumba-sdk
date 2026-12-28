/**
 * Import origins: the countries a wholesaler's bales come from. A store keeps ISO 3166-1 alpha-2 CODES
 * (`wholesale.getWholesaleStore().store.origins` is `['GB', 'US']`); people read NAMES. Show `originName(code)`,
 * never the code. One list and one name map, shared by the console, the marketplace and the platform's workers
 * (`@mitumba/utils` carries the same list; a test keeps them equal).
 *
 * Pure and isomorphic.
 */

export interface OriginCountry {
  /** ISO 3166-1 alpha-2, upper case. */
  code: string
  /** The name people read: 'UK', 'USA', 'UAE', 'Canada'. */
  name: string
  /** Other names the same country goes by, for search and for reading old free-text values. Lower case. */
  aliases: readonly string[]
}

/** The countries a store may say its bales come from, in the order a list shows them. */
export const ORIGIN_COUNTRIES: readonly OriginCountry[] = [
  { code: 'GB', name: 'UK', aliases: ['united kingdom', 'great britain', 'britain', 'england', 'scotland', 'wales', 'uk'] },
  { code: 'US', name: 'USA', aliases: ['united states', 'united states of america', 'america', 'us', 'usa'] },
  { code: 'CA', name: 'Canada', aliases: ['canadian'] },
  { code: 'CN', name: 'China', aliases: ['china (new stock)', 'chinese'] },
  { code: 'DE', name: 'Germany', aliases: ['german'] },
  { code: 'IT', name: 'Italy', aliases: ['italian'] },
  { code: 'NL', name: 'Netherlands', aliases: ['holland', 'the netherlands', 'dutch'] },
  { code: 'BE', name: 'Belgium', aliases: ['belgian'] },
  { code: 'FR', name: 'France', aliases: ['french'] },
  { code: 'JP', name: 'Japan', aliases: ['japanese'] },
  { code: 'KR', name: 'South Korea', aliases: ['korea', 'republic of korea', 'korean'] },
  { code: 'AU', name: 'Australia', aliases: ['australian', 'aussie'] },
  { code: 'AE', name: 'UAE', aliases: ['united arab emirates', 'emirates', 'dubai', 'uae'] },
  { code: 'PL', name: 'Poland', aliases: ['polish'] },
  { code: 'IE', name: 'Ireland', aliases: ['irish'] },
  { code: 'ES', name: 'Spain', aliases: ['spanish'] },
  { code: 'SE', name: 'Sweden', aliases: ['swedish'] },
  { code: 'DK', name: 'Denmark', aliases: ['danish'] },
  { code: 'NO', name: 'Norway', aliases: ['norwegian'] },
  { code: 'AT', name: 'Austria', aliases: ['austrian'] },
  { code: 'CH', name: 'Switzerland', aliases: ['swiss'] },
  { code: 'TR', name: 'Turkey', aliases: ['turkiye', 'türkiye', 'turkish'] },
  { code: 'IN', name: 'India', aliases: ['indian'] },
  { code: 'SA', name: 'Saudi Arabia', aliases: ['saudi'] },
  { code: 'HK', name: 'Hong Kong', aliases: [] },
  { code: 'SG', name: 'Singapore', aliases: [] },
]

/** The display name of each code in `ORIGIN_COUNTRIES`. */
export const ORIGIN_NAMES: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(ORIGIN_COUNTRIES.map((country) => [country.code, country.name])),
)

/** The most origins a store may name. */
export const MAX_ORIGINS = 20

/** Whether `value` is one of the codes in `ORIGIN_COUNTRIES` (upper case). */
export function isOriginCode(value: unknown): value is string {
  return typeof value === 'string' && Object.hasOwn(ORIGIN_NAMES, value)
}

/** The name to show for a code. A code that is not in the list is never shown as itself: the answer is `null`. */
export function originName(code: string): string | null {
  const upper = code.trim().toUpperCase()
  return isOriginCode(upper) ? ORIGIN_NAMES[upper]! : null
}

/** The names to show for a list of codes, in order, leaving out any code that is not in the list. */
export function originNames(codes: readonly string[]): string[] {
  return codes.map(originName).filter((name): name is string => name !== null)
}

const BY_TEXT: ReadonlyMap<string, string> = new Map(
  ORIGIN_COUNTRIES.flatMap((country) => [
    [country.code.toLowerCase(), country.code],
    [country.name.toLowerCase(), country.code],
    ...country.aliases.map((alias) => [alias, country.code] as [string, string]),
  ]),
)

/** The code a free-text value means ('UK', 'united states', 'gb'), or null when it names no country in the list. */
export function originCodeFromText(text: string): string | null {
  return BY_TEXT.get(text.trim().toLowerCase().replace(/\s+/g, ' ')) ?? null
}

/**
 * Reads a stored or typed list of origins as codes: each entry may be a code or an old free-text name. Order is kept,
 * duplicates dropped. `unknown` holds the entries that name no country in the list.
 */
export function readOrigins(values: readonly string[] | null | undefined): { codes: string[]; unknown: string[] } {
  const codes: string[] = []
  const unknown: string[] = []
  for (const value of values ?? []) {
    if (typeof value !== 'string' || value.trim() === '') continue
    const code = originCodeFromText(value)
    if (code === null) unknown.push(value.trim())
    else if (!codes.includes(code)) codes.push(code)
  }
  return { codes, unknown }
}

/** The options of an origin picker: each country with its name and the other names to search by. */
export function originOptions(): Array<{ value: string; label: string; keywords: string[] }> {
  return ORIGIN_COUNTRIES.map((country) => ({
    value: country.code,
    label: country.name,
    keywords: [...new Set([country.code, ...country.aliases])].filter((keyword) => keyword !== country.name.toLowerCase()),
  }))
}
