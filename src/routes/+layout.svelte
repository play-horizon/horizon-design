<!--
@component
The docs site's shell: a skip link that moves the focus to the page, the header (logo, name, theme
switch), the sidebar with every component page and a search over them (saying so, dropping into
place, when nothing matches), and the page itself, which slides up or down, in the order of the
sidebar, when the page changes (the library's own `slidePage`, as the apps use it). Below the `md` breakpoint
the sidebar moves into a `Sheet` that a menu button in the header opens, so the page keeps the
window's width. The sidebar scrolls the current page's entry into view.
-->
<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { page } from '$app/state';
	import { asset, resolve } from '$app/paths';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { theme } from '#lib/theme.svelte.js';
	import { slidePage } from '#lib/motion/page-transition.js';
	import { Sidebar, SidebarItem, SidebarSection } from '#lib/components/sidebar/index.js';
	import { ThemeSwitch } from '#lib/components/theme-switch/index.js';
	import { Input } from '#lib/components/input/index.js';
	import { Sheet } from '#lib/components/sheet/index.js';
	import { SkipNav } from '#lib/components/skip-nav/index.js';
	import { iconButtonVariants } from '#lib/components/button/index.js';
	import MingcuteMenuLine from '~icons/mingcute/menu-line';
	import MingcuteSearchLine from '~icons/mingcute/search-line';
	import { navigationGroups, pageOrder } from './navigation';
	import packageJson from '../../package.json';

	let { children } = $props();
	let search = $state('');
	let menuOpen = $state(false);

	const foundationsLabel = 'Tokens and motion';

	onMount(() => {
		// The browser tests wait for this mark: from then on the page reacts to input.
		document.documentElement.dataset.hydrated = '';
		return theme.initialize();
	});

	const current = $derived(page.params.section ?? '');

	const query = $derived(search.trim().toLowerCase());
	const showsFoundations = $derived(foundationsLabel.toLowerCase().includes(query));
	const groups = $derived.by(() => {
		if (!query) return navigationGroups;
		return navigationGroups
			.map((g) => ({ ...g, items: g.items.filter((i) => i.label.toLowerCase().includes(query)) }))
			.filter((g) => g.items.length > 0);
	});
	const matchesNothing = $derived(!showsFoundations && groups.length === 0);

	/**
	 * Scrolls the entry of the page `section` into view in the sidebar it is attached to, once
	 * mounted and again after each navigation, so a page far down the list shows its entry.
	 */
	function revealEntry(section: string): Attachment<HTMLElement> {
		return (sidebar) => {
			// The current entry is the one marked; `section` only makes the attachment run again.
			void section;
			sidebar.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest' });
		};
	}

	afterNavigate(() => {
		menuOpen = false;
	});

	let main = $state<HTMLElement>();

	/**
	 * Moves the focus to the page, for the skip link. The page can take the focus only until it
	 * loses it or a pointer presses on it: always focusable, a click anywhere on it would focus it,
	 * and the next Tab would start from its top instead of from the click.
	 */
	function focusPage() {
		if (!main) return;
		const page = main;
		const listening = new AbortController();
		const release = () => {
			page.removeAttribute('tabindex');
			listening.abort();
		};
		page.addEventListener('blur', release, { signal: listening.signal });
		page.addEventListener('pointerdown', release, { signal: listening.signal });
		page.tabIndex = -1;
		page.focus();
	}

	function sectionOf(pathname: string | undefined): string {
		const base = resolve('/');
		return (pathname ?? base).slice(base.length).replace(/\/$/, '');
	}

	onNavigate((navigation) => {
		const from = pageOrder.indexOf(sectionOf(navigation.from?.url.pathname));
		const to = pageOrder.indexOf(sectionOf(navigation.to?.url.pathname));
		if (from === to || from < 0 || to < 0) return;
		return new Promise((done) => {
			slidePage(to > from ? 'down' : 'up', async () => {
				done();
				// A failed or cancelled navigation is SvelteKit's to report; the slide just ends.
				await navigation.complete.catch(() => {});
			});
		});
	});
</script>

{#snippet navigation()}
	<div class="pt-3 pb-1">
		<Input bind:value={search} placeholder="Search components" aria-label="Search components">
			{#snippet start()}<MingcuteSearchLine aria-hidden="true" />{/snippet}
		</Input>
	</div>
	<!-- Always there, so screen readers announce the message when it appears. -->
	<p role="status">
		{#if matchesNothing}
			<span class="block animate-slide-in-from-above px-2.5 py-2 text-sm text-muted">
				No components match
			</span>
		{/if}
	</p>
	{#if showsFoundations}
		<SidebarSection label="Foundations">
			<SidebarItem href={resolve('/')} active={current === ''} label={foundationsLabel} />
		</SidebarSection>
	{/if}
	{#each groups as group (group.group)}
		<SidebarSection label={group.group}>
			{#each group.items as item (item.id)}
				<SidebarItem
					href={resolve('/[section]', { section: item.id })}
					active={current === item.id}
					label={item.label}
				/>
			{/each}
		</SidebarSection>
	{/each}
{/snippet}

<SkipNav onclick={focusPage}>Skip to content</SkipNav>

<div class="flex h-screen flex-col overflow-hidden">
	<header class="flex h-12 shrink-0 items-center gap-3 border-b border-border bg-sunken px-4">
		<Sheet
			bind:open={menuOpen}
			side="left"
			title="Components"
			closeLabel="Close the menu"
			triggerLabel="Open the menu"
			triggerClass={iconButtonVariants({ className: 'md:hidden' })}
			class="max-w-72"
			lazyMount
			unmountOnExit
		>
			{#snippet triggerIcon()}<MingcuteMenuLine aria-hidden="true" />{/snippet}
			<Sidebar
				label="Components"
				class="w-full border-r-0 bg-transparent"
				{@attach revealEntry(current)}
			>
				{@render navigation()}
			</Sidebar>
		</Sheet>
		<a href={resolve('/')} class="flex min-w-0 items-center gap-2.5 font-bold">
			<img src={asset('favicon.svg')} alt="" class="size-6.5 rounded-md" />
			<span class="truncate text-md">horizon-design</span>
		</a>
		<span class="font-mono text-xs text-faint max-sm:hidden">v{packageJson.version}</span>
		<ThemeSwitch
			class="ml-auto"
			labels={{ group: 'Theme', system: 'System', dark: 'Dark', light: 'Light' }}
		/>
	</header>

	<div class="flex min-h-0 flex-1">
		<Sidebar label="Components" class="w-56 shrink-0 max-md:hidden" {@attach revealEntry(current)}>
			{@render navigation()}
		</Sidebar>

		<!-- The focus the skip link gives it draws no ring around the whole page. -->
		<main
			bind:this={main}
			id="main-content"
			class="min-w-0 flex-1 overflow-y-auto outline-none"
			data-slide-region="alone"
		>
			<!-- A page's examples sit in a grid, whose implicit column would grow to its widest
			     example: the column takes the page's width instead, so an example wider than a phone
			     scrolls in its own box, not the page. -->
			<div class="mx-auto max-w-4xl px-4 py-6 md:px-8 md:py-10 [&>.grid]:grid-cols-[minmax(0,1fr)]">
				{@render children()}
			</div>
		</main>
	</div>
</div>

<style>
	:global(html, body) {
		height: 100%;
		overflow: hidden;
	}

	:global(.section-tag) {
		margin-bottom: 0.25rem;
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 600;
	}
</style>
