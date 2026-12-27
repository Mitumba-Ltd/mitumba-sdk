import type { SetMarketRefusal, UserProfile } from '../index'
import type { AuthModule } from '../modules/auth'

type Equal<Left, Right> = (<Value>() => Value extends Left ? 1 : 2) extends (<Value>() => Value extends Right ? 1 : 2) ? true : false
type Assert<Condition extends true> = Condition

export type ProfileMarket = Assert<Equal<UserProfile['market_code'], string | null>>
export type ProfileLocked = Assert<Equal<UserProfile['market_locked'], boolean | undefined>>
export type SetMarketResult = Assert<Equal<ReturnType<AuthModule['setMarket']>, Promise<UserProfile>>>
export const locked: SetMarketRefusal = { error: 'market_locked' }
