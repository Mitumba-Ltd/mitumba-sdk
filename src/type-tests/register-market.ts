import type { EmailRegisterInput, EmailRegisterMarketRefusal } from '../types/auth'

export const withMarket: EmailRegisterInput = { email: 'a@b.co', password: 'longenough', market: 'KE' }
export const refusal: EmailRegisterMarketRefusal = { error: 'market_unresolved' }
