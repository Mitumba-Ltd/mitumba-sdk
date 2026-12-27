import { describe, expect, it } from 'vitest'

import type { CheckoutRefusal, CheckoutRefusalCode, MarketRefusal, MarketRefusalCode, OnboardingMarketRefusal, PhoneRegisterMarketRefusal } from '../index'

describe('market refusal types', () => {
  it('types both codes on the shared body, the auth and onboarding aliases and the checkout refusal', () => {
    const unresolved: MarketRefusal = { error: 'market_unresolved', message: 'no market for this phone number prefix' }
    const unsupported: PhoneRegisterMarketRefusal = { error: 'market_not_supported' }
    const onboarding: OnboardingMarketRefusal = { error: 'market_unresolved' }
    const checkout: CheckoutRefusal = { error: 'market_unresolved' }
    const code: CheckoutRefusalCode = 'market_not_supported'
    const codes: MarketRefusalCode[] = [unresolved.error, unsupported.error, onboarding.error, checkout.error, code]
    expect(codes).toEqual(['market_unresolved', 'market_not_supported', 'market_unresolved', 'market_unresolved', 'market_not_supported'])
  })
})
