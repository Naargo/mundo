<script lang="ts">
  // The chat and the settings in the kit shell (top bar, drawer).
  import TopBar from '$shared/ui/TopBar.svelte'
  import Drawer from '$shared/ui/Drawer.svelte'
  import AccountMenu from '$shared/ui/AccountMenu.svelte'
  import ResetButton from '$shared/ui/ResetButton.svelte'
  import ThemeIcon from './components/ThemeIcon.svelte'
  import Chat from './components/Chat.svelte'
  import Settings from './components/Settings.svelte'
  import Words from './components/Words.svelte'
  import InstallBanner from '$shared/ui/InstallBanner.svelte'
  import PushBanner from '$shared/ui/PushBanner.svelte'
  import Toast from '$shared/ui/Toast.svelte'
  import { ago, studiedToday } from './lib/ago'
  import { reminder, refreshPush } from './lib/reminder.svelte'
  import { push } from './lib/push'
  import { tutor } from './lib/tutor.svelte'
  import { router } from './lib/router.svelte'
  import { account, login } from './lib/account.svelte'
  import { settings } from './lib/settings.svelte'

  let menuOpen = $state(false)

  // The asks (reference/behavior.md in the pwa kit): install once they've
  // had a real exchange with the tutor, then the daily reminder, one at a time.
  const engaged = $derived((tutor.messages?.filter((m) => m.role === 'user').length ?? 0) >= 3)
  let installShowing = $state(false)
  $effect(() => {
    if (account.user) push.keepPush().then(refreshPush)
  })
  router.onChange(() => (menuOpen = false))

  const view = $derived(router.route.view)
  const section = $derived(router.route.view === 'settings' ? router.route.section : undefined)
  const course = $derived(router.route.view === 'settings' ? router.route.course : undefined)
  const titles = { courses: 'Courses', course: 'Course', reminder: 'Daily reminder', openrouter: 'OpenRouter', account: 'Account' }
  const sectionTitle = $derived(section === 'course' ? (tutor.state?.courses.find((c) => c.code === course)?.name ?? 'Course') : section ? titles[section] : '')
  // A course in the menu opens its own conversation (/c/<code>).
  const wanted = $derived(router.route.view === 'chat' ? router.route.course : undefined)
  $effect(() => {
    const st = tutor.state
    if (wanted && st && wanted !== st.lang && st.courses.some((c) => c.code === wanted)) tutor.setLang(wanted).catch((e) => (tutor.notice = e instanceof Error ? e.message : String(e)))
  })
  // The clock the menu's "3 hours ago" reads: set when the menu opens, and
  // each minute on a computer, where the menu stays open as a sidebar.
  let now = $state(Date.now())
  $effect(() => {
    if (menuOpen) now = Date.now()
    const tick = setInterval(() => (now = Date.now()), 60_000)
    return () => clearInterval(tick)
  })
  const groups = $derived([
    {
      entries: (tutor.state?.courses ?? [])
        .filter((c) => tutor.state?.active.includes(c.code))
        .map((c) => {
          const last = tutor.state?.last?.[c.code]
          return { label: c.name, hash: `/c/${c.code}`, current: view === 'chat' && c.code === tutor.state?.lang, note: last ? ago(last, now) : undefined, done: studiedToday((tutor.state?.recent ?? []).filter((m) => m.lang === c.code), now) }
        }),
    },
    { entries: [{ label: 'Settings', hash: '/settings', current: view === 'settings' }] },
  ])
</script>

<div class="shell">
  {#if view === 'settings' && section}
    <TopBar leading="back" title={sectionTitle} onleading={() => router.back(section === 'course' ? '/settings/courses' : '/settings')} />
  {:else if view === 'settings'}
    <TopBar leading="back" title="Settings" onleading={() => router.back('/')} />
  {:else if view === 'words'}
    <TopBar leading="back" title="Words" onleading={() => router.back('/')} />
  {:else}
    <TopBar leading="menu" title={tutor.course?.short ?? 'Mundo'} onleading={() => (menuOpen = true)} trailing={account.user && tutor.course?.kind !== 'subject' ? wordsIcon : undefined} trailingLabel="Words" ontrailing={() => router.go('/words')} />
  {/if}
  <div class="body">
    {#if view === 'settings'}
      <div class="scroll"><Settings {section} {course} /></div>
    {:else if view === 'words'}
      <div class="scroll"><Words /></div>
    {:else}
      <Chat />
    {/if}
  </div>
</div>

{#snippet wordsIcon()}
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h11M4 10h11M4 15h7" /><path d="M17 13v6l2.5-1.5L22 19v-6" /></svg>
{/snippet}

<InstallBanner when={engaged} text="Install Mundo on this phone" hint="You can install Mundo any time from your browser's menu." bind:visible={installShowing} />
<PushBanner {push} storageKey="mundo.pushask.v1" when={engaged && !installShowing && !!tutor.state?.remindAt} text="Get a short reminder to practice each day?" hint="You can turn on the daily reminder any time, in Settings." ondone={(st) => (reminder.push = st)} />

<Toast />

<Drawer open={menuOpen} onclose={() => (menuOpen = false)} {groups}>
  {#snippet brand()}
    <span class="brand"><img src="/icons/icon-192.png" alt="" width="28" height="28" /><strong>Mundo</strong></span>
  {/snippet}
  {#snippet footer()}
    <div class="footer-row">
      {#if account.user}
        <AccountMenu name={account.user.name || account.user.email} picture={account.user.picture || null}>
          {#snippet menu(close)}
            <button role="menuitem" onclick={() => { close(); login.signOut() }}>Sign out</button>
          {/snippet}
        </AccountMenu>
      {:else}
        <button class="signin" onclick={() => login.signIn()}>Sign in</button>
        <span class="grow"></span>
      {/if}
      <button class="icon" onclick={() => (settings.dark = !settings.dark)} aria-label="Light or dark"><ThemeIcon /></button>
      <ResetButton />
      <span class="build">v{__BUILD__}</span>
    </div>
  {/snippet}
</Drawer>

<style>
  .shell {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .body {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  /* The chat scrolls its own list; every other page scrolls here. */
  .scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-y: contain;
  }
  @media (min-width: 768px) {
    .shell { margin-inline-start: min(78vw, 300px); }
  }
  .brand { display: flex; align-items: center; gap: 10px; font-size: 1.1rem; }
  .brand img { border-radius: 6px; }
  .footer-row { display: flex; align-items: center; gap: 4px; }
  .grow { flex: 1; }
  .signin {
    padding: 6px 14px;
    border-radius: 999px;
    background: var(--accent);
    color: var(--bg-surface);
    font-size: 0.85rem;
    font-weight: 500;
  }
  .icon {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: var(--text-secondary);
  }
  .icon :global(svg) { width: 18px; height: 18px; }
  .build { font-size: 0.7rem; color: var(--text-secondary); opacity: 0.7; font-variant-numeric: tabular-nums; margin-inline-start: 4px; }
</style>
