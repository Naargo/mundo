import { Router } from '$shared/lib/router.svelte'

export type Section = 'language' | 'tutor' | 'reminder' | 'openrouter' | 'account'
export type Route = { view: 'chat' } | { view: 'words' } | { view: 'settings'; section?: Section }

export const router = new Router<Route>({
  home: '/',
  parse(path) {
    if (path === '/settings') return { view: 'settings' }
    if (path === '/words') return { view: 'words' }
    const sec = path.match(/^\/settings\/(language|tutor|reminder|openrouter|account)$/)
    if (sec) return { view: 'settings', section: sec[1] as Section }
    return { view: 'chat' }
  },
})
