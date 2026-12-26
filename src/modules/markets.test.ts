import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient } from '../client'
import { MarketsModule } from './markets'
import type { IdentityDocumentType, Market, MarketBusinessTaxId, MarketFeesResponse, MarketIdentityDocument, MarketRegionsResponse, MarketsResponse } from '../types'

describe('MarketsModule', () => {
  let apiClient: APIClient
  let marketsModule: MarketsModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    marketsModule = new MarketsModule(apiClient)
  })

  describe('list', () => {
    it('calls GET /markets and returns the registry', async () => {
      const body: MarketsResponse = { version: 1, markets: [], updated_at: '2026-01-01T00:00:00Z' }
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)

      await expect(marketsModule.list()).resolves.toBe(body)
      expect(apiClient.get).toHaveBeenCalledWith('/markets', undefined, undefined)
    })

    it('types the business tax ID of a market as optional', async () => {
      const market: Market = {
        code: 'KE', slug: 'ke', name: 'Kenya', status: 'active',
        currency: { code: 'KES', minor_unit: 2, symbol: 'KSh', locale: 'en-KE' },
        locale: { default: 'en-KE', timezone: 'Africa/Nairobi' },
        phone: { calling_code: '+254', national_length: [9], example: '+254712345678' },
        regions: { label: 'County', plural: 'Counties' },
        payments: { method_types: ['mobile_money'] },
        fulfilment_methods: ['doorstep'],
        business_tax_id: { label: 'KRA PIN', example: 'A123456789Z', pattern: '^[AP]\\d{9}[A-Z]$' },
      }
      vi.spyOn(apiClient, 'get').mockResolvedValue({ version: 1, markets: [market], updated_at: '' } satisfies MarketsResponse)

      const result = await marketsModule.list()
      // Compile-time: the field is optional, and its parts are strings.
      const label: string | undefined = result.markets[0]?.business_tax_id?.label
      const taxId: MarketBusinessTaxId | undefined = result.markets[0]?.business_tax_id
      const older: Market = { ...market, business_tax_id: undefined }
      expect(label).toBe('KRA PIN')
      expect(new RegExp(taxId!.pattern).test(taxId!.example)).toBe(true)
      expect(older.business_tax_id).toBeUndefined()
    })

    it('types the accepted identity documents of a market as optional', async () => {
      const market: Market = {
        code: 'KE', slug: 'ke', name: 'Kenya', status: 'active',
        currency: { code: 'KES', minor_unit: 2, symbol: 'KSh', locale: 'en-KE' },
        locale: { default: 'en-KE', timezone: 'Africa/Nairobi' },
        phone: { calling_code: '+254', national_length: [9], example: '+254712345678' },
        regions: { label: 'County', plural: 'Counties' },
        payments: { method_types: ['mobile_money'] },
        fulfilment_methods: ['doorstep'],
        identity_documents: [{ id: 'national_id', label: 'National ID' }, { id: 'passport', label: 'Passport' }],
      }
      vi.spyOn(apiClient, 'get').mockResolvedValue({ version: 1, markets: [market], updated_at: '' } satisfies MarketsResponse)

      const result = await marketsModule.list()
      // Compile-time: the field is optional, ids are identity document types, labels are strings.
      const first: MarketIdentityDocument | undefined = result.markets[0]?.identity_documents?.[0]
      const id: IdentityDocumentType | undefined = first?.id
      const older: Market = { ...market, identity_documents: undefined }
      expect(id).toBe('national_id')
      expect(first?.label).toBe('National ID')
      expect(older.identity_documents).toBeUndefined()
    })

    it('returns the agreement versions when the backend sends them, and types without them', async () => {
      const market: Market = {
        code: 'KE', slug: 'ke', name: 'Kenya', status: 'active',
        currency: { code: 'KES', minor_unit: 2, symbol: 'KSh', locale: 'en-KE' },
        locale: { default: 'en-KE', timezone: 'Africa/Nairobi' },
        phone: { calling_code: '+254', national_length: [9], example: '+254712345678' },
        regions: { label: 'County', plural: 'Counties' },
        payments: { method_types: ['mobile_money'] },
        fulfilment_methods: ['doorstep'],
        agreement_versions: { seller_terms: '2026-12', wholesale_terms: '2026-12', privacy: '2026-12', biometric_consent: '2026-12' },
      }
      vi.spyOn(apiClient, 'get').mockResolvedValue({ version: 1, markets: [market], updated_at: '' } satisfies MarketsResponse)
      const result = await marketsModule.list()
      expect(result.markets[0]?.agreement_versions?.privacy).toBe('2026-12')
      const older: Market = { ...market, agreement_versions: undefined }
      expect(older.agreement_versions).toBeUndefined()
    })

    it('forwards request options', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue({ version: 1, markets: [], updated_at: '' })
      const controller = new AbortController()

      await marketsModule.list({ signal: controller.signal })

      expect(apiClient.get).toHaveBeenCalledWith('/markets', undefined, { signal: controller.signal })
    })

    it('propagates a failure instead of returning a partial registry', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('network down'))

      await expect(marketsModule.list()).rejects.toThrow('network down')
    })
  })

  describe('regions', () => {
    const body: MarketRegionsResponse = {
      version: 1,
      market_code: 'KE',
      label: 'County',
      plural: 'Counties',
      regions: [{ id: 'trans-nzoia', name: 'Trans-Nzoia' }],
      updated_at: '2026-01-01T00:00:00Z',
    }

    it('calls GET /markets/:code/regions and returns the regions', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)

      await expect(marketsModule.regions('KE')).resolves.toBe(body)
      expect(apiClient.get).toHaveBeenCalledWith('/markets/KE/regions', undefined, undefined)
    })

    it('uppercases and trims the market code', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)

      await marketsModule.regions(' ke ')

      expect(apiClient.get).toHaveBeenCalledWith('/markets/KE/regions', undefined, undefined)
    })

    it('encodes the code so it cannot escape the path segment', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)

      await marketsModule.regions('ke/../admin')

      expect(apiClient.get).toHaveBeenCalledWith('/markets/KE%2F..%2FADMIN/regions', undefined, undefined)
    })

    it('forwards request options', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)
      const controller = new AbortController()

      await marketsModule.regions('KE', { signal: controller.signal })

      expect(apiClient.get).toHaveBeenCalledWith('/markets/KE/regions', undefined, { signal: controller.signal })
    })

    it('propagates an unknown-market failure', async () => {
      vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('Market not found'))

      await expect(marketsModule.regions('ZZ')).rejects.toThrow('Market not found')
    })
  })

  describe('fees', () => {
    const body: MarketFeesResponse = {
      version: 1,
      market_code: 'KE',
      currency: 'KES',
      retail: { commission: { rate_bps: 230, fixed_minor: 1500, fixed_max_rate_bps: 500, cap_minor: null } },
      bale: { commission: { rate_bps: 400, fixed_minor: 5000, fixed_max_rate_bps: null, cap_minor: 300000 } },
      vat: { enabled: false, rate_bps: 1600 },
      updated_at: '2026-01-01T00:00:00Z',
    }

    it('calls GET /markets/:code/fees with the code uppercased and trimmed', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)

      await expect(marketsModule.fees(' ke ')).resolves.toBe(body)
      expect(apiClient.get).toHaveBeenCalledWith('/markets/KE/fees', undefined, undefined)
    })

    it('encodes the code so it cannot escape the path segment', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValue(body)

      await marketsModule.fees('ke/../admin')

      expect(apiClient.get).toHaveBeenCalledWith('/markets/KE%2F..%2FADMIN/fees', undefined, undefined)
    })
  })
})
