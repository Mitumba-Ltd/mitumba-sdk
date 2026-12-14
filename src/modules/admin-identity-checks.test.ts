import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient, APIError } from '../client'
import { MemoryTokenStore } from '../token-store'
import { AdminModule } from './admin'
import { DocumentsModule } from './documents'

describe('AdminModule identity checks', () => {
  let client: APIClient
  let admin: AdminModule

  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    admin = new AdminModule(client)
  })

  it('lists checks with GET /admin/identity-checks and the status filter', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: [] })
    await expect(admin.listIdentityChecks({ status: 'decided' })).resolves.toEqual({ data: [] })
    expect(client.get).toHaveBeenCalledWith('/admin/identity-checks', { status: 'decided' }, undefined)
  })

  it('lists checks without a filter', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: [] })
    await admin.listIdentityChecks()
    expect(client.get).toHaveBeenCalledWith('/admin/identity-checks', undefined, undefined)
  })

  it('surfaces invalid_status when listing', async () => {
    vi.spyOn(client, 'get').mockRejectedValue(new APIError(400, { error: 'invalid_status', message: 'Unknown status.' }))
    await expect(admin.listIdentityChecks({ status: 'nope' as never })).rejects.toMatchObject({ status: 400, code: 'invalid_status' })
  })

  it('approves a check, encoding its id and sending the body', async () => {
    vi.spyOn(client, 'post').mockResolvedValue({ ok: true, status: 'passed' })
    const input = { registered_name: 'Wanjiru Kamau', over_18: true }
    await expect(admin.approveIdentityCheck('idc/1', input)).resolves.toEqual({ ok: true, status: 'passed' })
    expect(client.post).toHaveBeenCalledWith('/admin/identity-checks/idc%2F1/approve', input, undefined)
  })

  it('surfaces under_18, check_decided and identity_in_use when approving', async () => {
    for (const code of ['under_18', 'check_decided', 'identity_in_use']) {
      vi.spyOn(client, 'post').mockRejectedValue(new APIError(409, { error: code, message: code }))
      await expect(admin.approveIdentityCheck('idc_1', { registered_name: 'A B', over_18: false })).rejects.toMatchObject({ status: 409, code })
    }
  })

  it('rejects a check with a result code and reason', async () => {
    vi.spyOn(client, 'post').mockResolvedValue({ ok: true, status: 'failed' })
    const input = { result_code: 'name_mismatch' as const, reason: 'Photo does not match the name.' }
    await expect(admin.rejectIdentityCheck('idc_1', input)).resolves.toEqual({ ok: true, status: 'failed' })
    expect(client.post).toHaveBeenCalledWith('/admin/identity-checks/idc_1/reject', input, undefined)
  })

  it('surfaces not_found and check_decided when rejecting', async () => {
    vi.spyOn(client, 'post').mockRejectedValueOnce(new APIError(404, { error: 'not_found', message: 'No such check.' }))
    await expect(admin.rejectIdentityCheck('idc_x', { result_code: 'not_found', reason: 'None.' })).rejects.toMatchObject({ status: 404, code: 'not_found' })
    vi.spyOn(client, 'post').mockRejectedValueOnce(new APIError(409, { error: 'check_decided', message: 'Decided.' }))
    await expect(admin.rejectIdentityCheck('idc_1', { result_code: 'not_found', reason: 'None.' })).rejects.toMatchObject({ status: 409, code: 'check_decided' })
  })
})

describe('DocumentsModule identity check subject', () => {
  it('uploads an identity document for an identity check id', async () => {
    const client = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    vi.spyOn(client, 'post').mockResolvedValue({ id: 'doc_1' })
    await new DocumentsModule(client).upload({ file: new Blob(['x']), purpose: 'identity_document', subjectId: 'idc_1' })
    const form = vi.mocked(client.post).mock.calls[0]![1] as FormData
    expect(form.get('purpose')).toBe('identity_document')
    expect(form.get('subject_id')).toBe('idc_1')
  })

  it('surfaces check_closed', async () => {
    const client = new APIClient({ baseUrl: 'https://api.mitumba.test', tokenStore: new MemoryTokenStore() })
    vi.spyOn(client, 'post').mockRejectedValue(new APIError(409, { error: 'check_closed', message: 'Closed.' }))
    await expect(new DocumentsModule(client).upload({ file: new Blob(['x']), purpose: 'identity_document', subjectId: 'idc_1' })).rejects.toMatchObject({ status: 409, code: 'check_closed' })
  })
})