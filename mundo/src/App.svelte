<script lang="ts">
  // The chat and the settings in the kit shell (top bar, drawer).
  import TopBar from '$shared/ui/TopBar.svelte'
  import Drawer from '$shared/ui/Drawer.svelte'
  import AccountMenu from '$shared/ui/AccountMenu.svelte'
  import ResetButton from '$shared/ui/ResetButton.svelte'
  import ThemeIcon from './components/ThemeIcon.svelte'
  import Chat from './components/Chat.svelte'
  import Settings from './components/Settings.svelte'
  import { router } from './lib/router.svelte'
  import { account, login } from './lib/account.svelte'
  import { settings } from './lib/settings.svelte'

  let menuOpen = $state(false)
  router.onChange(() => (menuOpen = false))

  const view = $derived(router.route.view)
  const section = $derived(router.route.view === 'settings' ? router.route.section : undefined)
  const titles = { tutor: 'Tutor', account: 'Account' }
  const entries = $derived([
    { label: 'Lesson', hash: '/', current: view === 'chat' },
    { label: 'Settings', hash: '/settings', current: view === 'settings' },
  ])
</script>

<div class="shell">
  {#if view === 'settings' && section}
    <TopBar leading="back" title={titles[section]} onleading={() => router.back('/settings')} />
  {:else if view === 'settings'}
    <TopBar leading="back" title="Settings" onleading={() => router.back('/')} />
  {:else}
    <TopBar leading="menu" title="Mundo" onleading={() => (menuOpen = true)} />
  {/if}
  <div class="body">
    {#if view === 'settings'}
      <div class="scroll"><Settings {section} /></div>
    {:else}
      <Chat />
    {/if}
  </div>
</div>

<Drawer open={menuOpen} onclose={() => (menuOpen = false)} {entries}>
  {#snippet brand()}
    <span class="brand">Mundo</span>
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
  .brand {
    font-family: var(--font-title);
    font-weight: 600;
    font-size: 1.4rem;
    color: var(--accent-text);
  }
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
