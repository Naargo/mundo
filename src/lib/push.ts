// Push on this device, for the daily reminder (pwa-kit push/lib/push.ts).
import { makePush, type PushState } from '$shared/lib/push'
import { apiJson } from './api'

const kit = makePush({ apiJson, storageKey: 'mundo.push.v1' })

// On Android 13 and later the browser's permission prompt can come back
// before the person taps Allow in the system dialog, so the first answer
// isn't "granted" and nothing gets subscribed. Remember that they asked,
// and finish turning it on as soon as the permission shows up as granted.
const PENDING = 'mundo.pushpending.v1'
const pending = (on?: boolean) => {
  try {
    if (on === undefined) return localStorage.getItem(PENDING) === '1'
    on ? localStorage.setItem(PENDING, '1') : localStorage.removeItem(PENDING)
  } catch {}
  return false
}
const granted = () => typeof Notification !== 'undefined' && Notification.permission === 'granted'
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function enablePush(): Promise<PushState> {
  pending(true)
  let s = await kit.enablePush()
  for (let i = 0; s === 'off' && i < 10 && !granted(); i++) await wait(500)
  if (s === 'off' && granted()) s = await kit.enablePush()
  if (s !== 'off') pending(false)
  return s
}

async function disablePush(): Promise<PushState> {
  pending(false)
  return kit.disablePush()
}

// The state, finishing an enable the permission dialog cut short.
async function pushState(): Promise<PushState> {
  const s = await kit.pushState()
  if (s === 'off' && pending() && granted()) return enablePush().catch(() => s)
  if (s !== 'off') pending(false)
  return s
}

export const push = { ...kit, enablePush, disablePush, pushState }
