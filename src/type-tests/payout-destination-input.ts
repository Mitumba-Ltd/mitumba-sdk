import type { AddPayoutDestinationInput, PayoutMethodOption } from '../index'

// The known shapes still type, and a method id no member names compiles with whichever fields it asks for.
export const known: AddPayoutDestinationInput = { method: 'mpesa_till', till_number: '123456' }
export const other: AddPayoutDestinationInput = { method: 'xx_wallet', phone: '+9991234567', make_default: true }
export const bank: AddPayoutDestinationInput = { method: 'xx_bank', bank_id: 'b1', account_number: '1' }

// @ts-expect-error a field that no payout method takes is refused
export const unknownField: AddPayoutDestinationInput = { method: 'xx_wallet', iban: 'x' }

// A payout method a shop is offered says what to ask for.
export const asksForPhone: PayoutMethodOption = { id: 'xx_wallet', name: 'XX Wallet', enabled: true, input: 'phone' }
export const asksForTill: PayoutMethodOption = { id: 'xx_till', name: 'XX Till (Buy Goods)', enabled: true, input: 'short_code', label_prefix: 'Till' }
export const olderBackend: PayoutMethodOption = { id: 'xx_wallet', name: 'XX Wallet', enabled: true }
// @ts-expect-error an input kind no method asks for is refused
export const badInput: PayoutMethodOption = { id: 'x', name: 'X', enabled: true, input: 'iban' }
