import { Router } from '$shared/lib/router.svelte'

export type Section = 'courses' | 'course' | 'reminder' | 'openrouter' | 'account'
// A course's chat is /c/<code>; / is the one open last.
export type Route = { view: 'chat'; course?: string } | { view: 'words' } | { view: 'settings'; section?: Section; course?: string }

export const router = new Router<Route>({
  home: '/',
  parse(path) {
    if (path === '/settings') return { view: 'settings' }
    if (path === '/words') return { view: 'words' }
    if (path === '/settings/language' || path === '/settings/tutor') return { view: 'settings', section: 'courses' }
    const one = path.match(/^\/settings\/course\/([\w-]+)$/)
    if (one) return { view: 'settings', section: 'course', course: one[1] }
    const sec = path.match(/^\/settings\/(courses|reminder|openrouter|account)$/)
    if (sec) return { view: 'settings', section: sec[1] as Section }
    const c = path.match(/^\/c\/([\w-]+)$/)
    if (c) return { view: 'chat', course: c[1] }
    return { view: 'chat' }
  },
})
