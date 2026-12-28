import { describe, expect, it } from 'vitest'
import { MAX_ORIGINS, ORIGIN_COUNTRIES, ORIGIN_NAMES, isOriginCode, originCodeFromText, originName, originNames, originOptions, readOrigins } from './origins'

describe('origins', () => {
  it('keeps the seed countries with their display names', () => {
    for (const code of ['GB', 'US', 'CA', 'CN', 'DE', 'IT', 'NL', 'BE', 'FR', 'JP', 'KR', 'AU', 'AE']) expect(isOriginCode(code)).toBe(true)
    expect(ORIGIN_NAMES).toMatchObject({ GB: 'UK', US: 'USA', AE: 'UAE', CA: 'Canada' })
  })

  it('has unique upper-case codes and unique names', () => {
    const codes = ORIGIN_COUNTRIES.map((country) => country.code)
    expect(new Set(codes).size).toBe(codes.length)
    expect(codes.every((code) => /^[A-Z]{2}$/.test(code))).toBe(true)
    const names = ORIGIN_COUNTRIES.map((country) => country.name)
    expect(new Set(names).size).toBe(names.length)
    expect(MAX_ORIGINS).toBe(20)
  })

  it('names a code and never shows an unknown one as itself', () => {
    expect(originName('gb')).toBe('UK')
    expect(originName('ZZ')).toBeNull()
    expect(originNames(['US', 'ZZ', 'AE'])).toEqual(['USA', 'UAE'])
  })

  it('reads free text and codes as codes', () => {
    expect(originCodeFromText(' United  States ')).toBe('US')
    expect(originCodeFromText('uk')).toBe('GB')
    expect(originCodeFromText('Korea')).toBe('KR')
    expect(originCodeFromText('gb')).toBe('GB')
    expect(originCodeFromText('Atlantis')).toBeNull()
    expect(readOrigins(['UK', 'USA', 'england', 'Canada', 'Atlantis', ' ', 'CA'])).toEqual({ codes: ['GB', 'US', 'CA'], unknown: ['Atlantis'] })
    expect(readOrigins(null)).toEqual({ codes: [], unknown: [] })
  })

  it('makes picker options that search by the other names', () => {
    const gb = originOptions().find((option) => option.value === 'GB')!
    expect(gb.label).toBe('UK')
    expect(gb.keywords).toContain('united kingdom')
  })
})
