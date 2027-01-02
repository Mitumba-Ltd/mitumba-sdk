import type { AddPayoutDestinationInput } from '../index'

// The known shapes still type, and a method id no member names compiles with whichever fields it asks for.
export const known: AddPayoutDestinationInput = { method: 'mpesa_till', till_number: '123456' }
export const other: AddPayoutDestinationInput = { method: 'xx_wallet', phone: '+9991234567', make_default: true }
export const bank: AddPayoutDestinationInput = { method: 'xx_bank', bank_id: 'b1', account_number: '1' }

// @ts-expect-error a field that no payout method takes is refused
export const unknownField: AddPayoutDestinationInput = { method: 'xx_wallet', iban: 'x' }
