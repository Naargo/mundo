// Push on this device, for the daily reminder (pwa-kit push/lib/push.ts).
import { makePush } from '$shared/lib/push'
import { apiJson } from './api'

export const push = makePush({ apiJson, storageKey: 'mundo.push.v1' })
