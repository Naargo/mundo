// Per-device settings, in localStorage.
const KEY = 'mundo.settings'

interface Settings {
  dark: boolean
}
const defaults: Settings = { dark: true }

function load(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { ...defaults }
  }
}

class Store {
  #s = $state(load())
  get dark() { return this.#s.dark }
  set dark(v: boolean) { this.#s.dark = v; this.#save() }
  #save() {
    localStorage.setItem(KEY, JSON.stringify(this.#s))
    applyTheme()
  }
}

export const settings = new Store()

export function applyTheme() {
  document.documentElement.classList.toggle('dark', settings.dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.dark ? '#14181c' : '#e3eaf5')
}
