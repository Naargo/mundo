// pwa-kit: shell/src/main.ts v15
import './app.css'
import { mount } from 'svelte'
import App from './App.svelte'
import { updates } from '$shared/lib/updates.svelte'
import { applyTheme } from './lib/settings.svelte'
import { router } from './lib/router.svelte'
import { login } from './lib/account.svelte'
import { tutor } from './lib/tutor.svelte'

applyTheme()
// A silent update waits while the tutor is answering.
updates.init({ canReload: () => !tutor.busy })
router.start()
// A tapped notification while the app is open: the service worker focuses
// it and says where to go (public/push-sw.js), the reminder's course.
navigator.serviceWorker?.addEventListener('message', (e) => {
  const url = (e.data as { type?: string; url?: string } | null)?.type === 'open' ? (e.data.url as string) : ''
  const hash = url.includes('#') ? url.slice(url.indexOf('#')) : ''
  if (hash && hash !== location.hash) location.hash = hash
})
// Finishes a sign-in that fell back to a full redirect, and slides the token.
// Then back from OpenRouter's sign-in, if that's where we've been.
login
  .handleRedirect()
  .then(() => tutor.finishConnect())
  .catch(() => {})

export default mount(App, { target: document.getElementById('app')! })
