import type { UserProfile } from '../index'

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false

type Assert<Condition extends true> = Condition

// An account with a passkey or a phone only has no password: the profile says so, and an older server leaves it out.
export type HasPassword = Assert<Equal<UserProfile['has_password'], boolean | undefined>>
