import { describe, it, expect, vi, beforeEach } from 'vitest'
import { APIClient, APIError } from '../client'
import { AuthModule } from './auth'
import { MemoryTokenStore } from '../token-store'

describe('AuthModule phone verification and step-up SMS', () => {
  let apiClient: APIClient
  let auth: AuthModule

  beforeEach(() => {
    apiClient = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    auth = new AuthModule(apiClient)
  })

  describe('sendPhoneCode', () => {
    it('calls POST /auth/phone/verify/send with the phone', async () => {
      const sent = { masked: '0712 ••• 678', resend_after: 60 }
      vi.spyOn(apiClient, 'post').mockResolvedValue(sent)
      const result = await auth.sendPhoneCode('0712345678')
      expect(apiClient.post).toHaveBeenCalledWith('/auth/phone/verify/send', { phone: '0712345678' }, undefined)
      expect(result).toEqual(sent)
    })

    it('rejects with phone_in_use', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(409, { error: 'phone_in_use', message: 'In use.' }))
      await expect(auth.sendPhoneCode('0712345678')).rejects.toMatchObject({ status: 409, code: 'phone_in_use' })
    })

    it('rejects with rate_limited', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(429, { error: 'rate_limited', message: 'Slow down.' }, { retry_after: 30 }))
      await expect(auth.sendPhoneCode('0712345678')).rejects.toMatchObject({ status: 429, body: { retry_after: 30 } })
    })
  })

  describe('confirmPhoneCode', () => {
    it('calls POST /auth/phone/verify/confirm with the phone and code', async () => {
      const confirmed = { phone: '+254712345678', phone_verified_at: '2026-01-01T00:00:00Z' }
      vi.spyOn(apiClient, 'post').mockResolvedValue(confirmed)
      const result = await auth.confirmPhoneCode('0712345678', '123456')
      expect(apiClient.post).toHaveBeenCalledWith('/auth/phone/verify/confirm', { phone: '0712345678', code: '123456' }, undefined)
      expect(result).toEqual(confirmed)
    })

    it.each([
      [400, 'invalid_code'],
      [410, 'code_expired'],
      [429, 'too_many_attempts'],
    ])('rejects with %i %s', async (status, code) => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(status, { error: code, message: code }))
      await expect(auth.confirmPhoneCode('0712345678', '000000')).rejects.toMatchObject({ status, code })
    })
  })

  describe('sendStepUpSms', () => {
    it('calls POST /auth/step-up/sms/send without a body', async () => {
      const sent = { masked: '0712 ••• 678', resend_after: 60 }
      vi.spyOn(apiClient, 'post').mockResolvedValue(sent)
      const result = await auth.sendStepUpSms()
      expect(apiClient.post).toHaveBeenCalledWith('/auth/step-up/sms/send', undefined, undefined)
      expect(result).toEqual(sent)
    })

    it('rejects with no_verified_phone', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(409, { error: 'no_verified_phone', message: 'No phone.' }))
      await expect(auth.sendStepUpSms()).rejects.toMatchObject({ status: 409, code: 'no_verified_phone' })
    })

    it('rejects with phone_recently_changed', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(403, { error: 'phone_recently_changed', message: 'Changed.' }))
      await expect(auth.sendStepUpSms()).rejects.toMatchObject({ status: 403, code: 'phone_recently_changed' })
    })
  })

  describe('verifyStepUpSms', () => {
    it('calls POST /auth/step-up/sms/verify and stores the returned session', async () => {
      const session = { access_token: 'a', refresh_token: 'r', expires_in: 900 }
      vi.spyOn(apiClient, 'post').mockResolvedValue(session)
      vi.spyOn(apiClient, 'setSession').mockResolvedValue(undefined)
      const result = await auth.verifyStepUpSms('123456')
      expect(apiClient.post).toHaveBeenCalledWith('/auth/step-up/sms/verify', { code: '123456' }, undefined)
      expect(apiClient.setSession).toHaveBeenCalledWith(session)
      expect(result).toEqual(session)
    })

    it('does not store a session when the code is wrong', async () => {
      vi.spyOn(apiClient, 'post').mockRejectedValue(new APIError(400, { error: 'invalid_code', message: 'Wrong code.' }))
      vi.spyOn(apiClient, 'setSession').mockResolvedValue(undefined)
      await expect(auth.verifyStepUpSms('000000')).rejects.toBeInstanceOf(APIError)
      expect(apiClient.setSession).not.toHaveBeenCalled()
    })
  })
})
