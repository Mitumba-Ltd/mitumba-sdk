import type { StoreAuditParams } from '../types/teams'

/** The query of an audit log read: several kinds go joined by commas, and a part left out is not sent. */
export function auditQuery(params?: StoreAuditParams): Record<string, string | number> | undefined {
  if (!params) return undefined
  const query: Record<string, string | number> = {}
  if (params.page !== undefined) query['page'] = params.page
  if (params.cursor !== undefined) query['cursor'] = params.cursor
  if (params.limit !== undefined) query['limit'] = params.limit
  if (params.actor_id !== undefined) query['actor_id'] = params.actor_id
  const actions = Array.isArray(params.action) ? params.action.join(',') : params.action
  if (actions) query['action'] = actions
  return query
}
