// This device's push state, shared by the banner and Settings, so turning
// the reminder on from one shows in the other. Read again whenever the app
// comes back to the front: the phone's own settings can change it.
import type { PushState } from '$shared/lib/push'
import { push } from './push'

export const reminder = $state({ push: null as PushState | null })

export async function refreshPush(): Promise<PushState> {
  const s = await push.pushState()
  reminder.push = s
  return s
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshPush()
  })
}
