import type { MitumbaClientConfig, SessionEnded } from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

// A handler written before the reason existed still fits, and a new one may take it.
export type OldHandler = Assert<(() => void) extends NonNullable<MitumbaClientConfig['onAuthExpired']> ? true : false>
export type ReasonArgument = Assert<Equal<Parameters<NonNullable<MitumbaClientConfig['onAuthExpired']>>[0], SessionEnded | undefined>>
export type ReasonShape = Assert<Equal<SessionEnded['reason'], 'session_revoked'>>
