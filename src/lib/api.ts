import { makeApi, type ApiOptions } from '$shared/lib/api'
import { login } from './account.svelte'

const base = makeApi(login)

// The reader's timezone on every request, so the tutor keeps
// each moment in the local time it happened (and its offset).
function zone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  } catch {
    return ''
  }
}
const withZone = (opts: ApiOptions = {}): ApiOptions => ({ ...opts, headers: { ...opts.headers, 'X-Timezone': zone() } })

export const api = (path: string, opts?: ApiOptions) => base.api(path, withZone(opts))
export const apiJson = <T = unknown>(path: string, opts?: ApiOptions) => base.apiJson<T>(path, withZone(opts))
