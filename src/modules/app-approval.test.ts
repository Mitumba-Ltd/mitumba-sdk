import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIClient } from '../client'
import { MitumbaClient } from '../index'
import { AppApprovalModule, approverMessages } from './app-approval'

describe('AppApprovalModule', () => {
  let client: APIClient
  let approval: AppApprovalModule
  beforeEach(() => {
    client = new APIClient({ baseUrl: 'https://api.mitumba.test' })
    approval = new AppApprovalModule(client)
  })

  it('names the strings a device signs', () => {
    expect(approverMessages.register('u1', 'install-1')).toBe('mitumba-approver-register.u1.install-1')
    expect(approverMessages.remove('u1', 'install-1')).toBe('mitumba-approver-remove.u1.install-1')
    expect(approverMessages.answer('ap 1', '47', 'n')).toBe('mitumba-approval.ap 1.47.n')
  })

  it('starts an approval and waits, storing the session once approved', async () => {
    vi.spyOn(client, 'post').mockResolvedValue({ approval_id: 'ap', number: 47, expires_at: 't' })
    await expect(approval.start('tok')).resolves.toEqual({ approval_id: 'ap', number: 47, expires_at: 't' })
    expect(client.post).toHaveBeenLastCalledWith('/auth/2fa/login/approval/start', { temp_token: 'tok' }, undefined)

    const setSession = vi.spyOn(client, 'setSession').mockResolvedValue()
    const get = vi.spyOn(client, 'get').mockResolvedValueOnce({ status: 'pending', expires_at: 't' })
    await expect(approval.wait('ap/1', 'tok')).resolves.toEqual({ status: 'pending', expires_at: 't' })
    expect(get).toHaveBeenLastCalledWith('/auth/2fa/login/approval/ap%2F1', { temp_token: 'tok' }, undefined)
    expect(setSession).not.toHaveBeenCalled()
    get.mockResolvedValueOnce({ status: 'approved', access_token: 'a', refresh_token: 'r', expires_in: 900 })
    await approval.wait('ap', 'tok')
    expect(setSession).toHaveBeenCalledWith({ status: 'approved', access_token: 'a', refresh_token: 'r', expires_in: 900 })
  })

  it('reads and answers approvals on a device', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: [{ id: 'ap' }] })
    await expect(approval.pending('install-1')).resolves.toEqual([{ id: 'ap' }])
    expect(client.get).toHaveBeenLastCalledWith('/auth/2fa/approvals/pending', { install_id: 'install-1' }, undefined)
    vi.spyOn(client, 'post').mockResolvedValue({ status: 'approved' })
    await approval.answer('ap', { install_id: 'install-1', choice: 47, signature: 'sig' })
    expect(client.post).toHaveBeenLastCalledWith('/auth/2fa/approvals/ap/answer', { install_id: 'install-1', choice: 47, signature: 'sig' }, undefined)
  })

  it('manages approver devices and turns the method on', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: [], available: true })
    await approval.listDevices()
    expect(client.get).toHaveBeenLastCalledWith('/auth/2fa/approvers', undefined, undefined)
    vi.spyOn(client, 'post').mockResolvedValue({ ok: true })
    const input = { install_id: 'install-1', public_key: 'pk', name: 'Pixel', signature: 'sig' }
    await approval.registerDevice(input)
    expect(client.post).toHaveBeenLastCalledWith('/auth/2fa/approvers', input, undefined)
    await approval.removeThisDevice({ install_id: 'install-1', signature: 'sig' })
    expect(client.post).toHaveBeenLastCalledWith('/auth/2fa/approvers/self/remove', { install_id: 'install-1', signature: 'sig' }, undefined)
    await approval.enable()
    expect(client.post).toHaveBeenLastCalledWith('/auth/2fa/app/enable', undefined, undefined)
    vi.spyOn(client, 'delete').mockResolvedValue({ ok: true })
    await approval.removeDevice('d 1', { code: '123456' })
    expect(client.delete).toHaveBeenLastCalledWith('/auth/2fa/approvers/d%201', { code: '123456' }, undefined)
  })

  it('is on the client', () => {
    expect(new MitumbaClient({ baseUrl: 'https://api.mitumba.test' }).appApproval).toBeInstanceOf(AppApprovalModule)
  })
})
