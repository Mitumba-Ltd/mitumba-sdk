import { APIClient } from '../client'
import type { AppUpdatePolicy, AppUpdatePolicyQuery, RequestOptions } from '../types'

export class AppModule {
  constructor(private readonly client: APIClient) {}

  /**
   * What to show at launch for an app update: the minimum supported version, the latest version, the store URL and
   * a message, for one app and platform. Public (no sign-in) and cacheable for five minutes. Send `version` to get
   * `status`: `update_required` below the minimum (block the app), `update_available` below the latest (offer it),
   * otherwise `ok`. With no policy set every field is null and `status` is `ok`: hide both screens.
   *
   * @throws {APIError} `400 invalid_input` for an unknown app or platform, or a version that is not `1.4` or `1.4.2`.
   */
  async updatePolicy(query: AppUpdatePolicyQuery, options?: RequestOptions): Promise<AppUpdatePolicy> {
    return this.client.get<AppUpdatePolicy>('/auth/app-update-policy', { app: query.app, platform: query.platform, version: query.version }, options)
  }
}
