// pwa-kit: login/lib/account.example.svelte.ts v1
// The one login instance, and the signed-in user as Svelte state.
// main.ts calls login.handleRedirect() once.
import { FinereliLogin, type LoginUser } from '$shared/lib/finereli-login'

export const login = new FinereliLogin({ storageKey: 'mundo.login' })

class Account {
  user = $state<LoginUser | null>(login.user)
  constructor() {
    login.onChange((u) => (this.user = u))
  }
}

export const account = new Account()
