import { Router } from '$shared/lib/router.svelte'

export type Section = 'courses' | 'tutor' | 'reminder' | 'openrouter' | 'account'
// A course's chat is /c/<code>; / is the one open last.
export type Route = { view: 'chat'; course?: string } | { view: 'words' } | { view: 'settings'; section?: Section }

export const router = new Router<Route>({
  home: '/',
  parse(path) {
    if (path === '/settings') return { view: 'settings' }
    if (path === '/words') return { view: 'words' }
    if (path === '/settings/language') return { view: 'settings', section: 'courses' }
    const sec = path.match(/^\/settings\/(courses|tutor|reminder|openrouter|account)$/)
    if (sec) return { view: 'settings', section: sec[1] as Section }
    const c = path.match(/^\/c\/([\w-]+)$/)
    if (c) return { view: 'chat', course: c[1] }
    return { view: 'chat' }
  },
})
