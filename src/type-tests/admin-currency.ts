import type { AdminCollection, CreateCollectionInput, StatsTimeseriesPoint } from '../index'

const point: StatsTimeseriesPoint = { day: '2027-01-01', value: 10, currency_code: 'KES' }
const plain: StatsTimeseriesPoint = { day: '2027-01-01', value: 10 }
const input: CreateCollectionInput = { name: 'Denim', market_code: 'KE' }
// @ts-expect-error the market code is a string or null
const bad: CreateCollectionInput = { name: 'Denim', market_code: 1 }
const collection = null as unknown as AdminCollection
const market: string | null | undefined = collection.market_code

export { point, plain, input, bad, market }
