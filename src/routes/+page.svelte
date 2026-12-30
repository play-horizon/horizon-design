<!--
@component
The docs site's foundations page: the library's version and how many components each entry point
holds (counted from the navigation), every colour token side by side in both themes with its hex and
OKLCH values, the type scale, radius, elevation, the animations (each replayed by pressing it), and
the page motion (theme crossfade, navigation slide).
-->
<script lang="ts">
	import { tokenValues, type ColorToken } from '#lib/generated/tokens.js';
	import { theme } from '#lib/theme.svelte.js';
	import { slidePage, type SlideDirection } from '#lib/motion/page-transition.js';
	import { Button } from '#lib/components/button/index.js';
	import { navigationGroups } from './navigation';
	import packageJson from '../../package.json';

	const count = (kit: 'general' | 'editor') =>
		navigationGroups
			.filter((group) => group.kit === kit)
			.reduce((sum, group) => sum + group.items.length, 0);

	const tokens = Object.keys(tokenValues.dark) as ColorToken[];
	const themes = ['dark', 'light'] as const;
	const themeNames = { dark: 'Dark', light: 'Light' } as const;
	// Full class names, so Tailwind finds them in the source.
	const textSizes = [
		'text-2xs',
		'text-xs',
		'text-sm',
		'text-base',
		'text-md',
		'text-lg',
		'text-xl',
		'text-2xl',
		'text-3xl',
		'text-4xl'
	];
	const displaySizes = ['text-display-sm', 'text-display', 'text-display-lg'];
	const radii = [
		'rounded-xs',
		'rounded-sm',
		'rounded-md',
		'rounded-lg',
		'rounded-xl',
		'rounded-2xl',
		'rounded-full'
	];
	const shadows = ['shadow-sm', 'shadow-md', 'shadow-lg', 'inset-shadow-highlight'];

	/**
	 * Every `animate-*` utility of the theme, with what it is for. An exit keeps its last frame
	 * (`forwards`) in the demo, where a component removes the element it plays on once it ends.
	 */
	const animations = [
		{ name: 'animate-expand', use: 'A collapsible section opening to its height.' },
		{ name: 'animate-collapse', use: 'A collapsible section closing.', exit: true },
		{ name: 'animate-fade-in', use: 'Backdrops and tooltips appearing.' },
		{ name: 'animate-fade-out', use: 'Backdrops and tooltips leaving.', exit: true },
		{ name: 'animate-zoom-in', use: 'Dialogs, popovers and menus opening.' },
		{ name: 'animate-zoom-out', use: 'Dialogs, popovers and menus closing.', exit: true },
		{
			name: 'animate-slide-in-from-below',
			use: 'An element rising a few pixels into place, such as content above its trigger.'
		},
		{
			name: 'animate-slide-in-from-above',
			use: 'An element dropping a few pixels into place, such as a message under a field.'
		},
		{
			name: 'animate-slide-out-to-below',
			use: 'The exit of an element that rose into place.',
			exit: true
		},
		{
			name: 'animate-slide-out-to-above',
			use: 'The exit of an element that dropped into place.',
			exit: true
		},
		{ name: 'animate-sheet-enter-right', use: 'A sheet sliding in from the right edge.' },
		{ name: 'animate-sheet-exit-right', use: 'A sheet leaving by the right edge.', exit: true },
		{ name: 'animate-sheet-enter-left', use: 'A sheet sliding in from the left edge.' },
		{ name: 'animate-sheet-exit-left', use: 'A sheet leaving by the left edge.', exit: true },
		{ name: 'animate-sheet-enter-top', use: 'A sheet sliding in from the top edge.' },
		{ name: 'animate-sheet-exit-top', use: 'A sheet leaving by the top edge.', exit: true },
		{ name: 'animate-sheet-enter-bottom', use: 'A sheet sliding in from the bottom edge.' },
		{ name: 'animate-sheet-exit-bottom', use: 'A sheet leaving by the bottom edge.', exit: true },
		{ name: 'animate-swap-in', use: 'The icon a swap shows, after the other one leaves.' },
		{ name: 'animate-swap-out', use: 'The icon a swap hides.', exit: true }
	];

	/** How many times each animation was played: a change of count replays it. */
	let plays = $state<Record<string, number>>({});

	let slideStep = $state(0);

	function slideDemo(direction: SlideDirection) {
		slidePage(direction, () => {
			slideStep += direction === 'forward' || direction === 'down' ? 1 : -1;
		});
	}
</script>

<svelte:head>
	<title>horizon-design</title>
	<meta
		name="description"
		content="horizon-design, Horizon's design system and Svelte 5 component library."
	/>
</svelte:head>

<p class="section-tag">Foundations</p>
<h1 class="text-3xl font-bold">Tokens and motion</h1>
<p class="mt-2 max-w-2xl text-fg-2" data-testid="library-summary">
	horizon-design {packageJson.version}: {count('general')} components in <code>horizon-design</code>
	and
	{count('editor')} for a game editor in <code>horizon-design/editor</code>, each with a playground
	of its props and every variant on its page.
</p>
<p class="mt-2 max-w-2xl text-fg-2">
	One OKLCH palette, mapped onto semantic tokens per theme. Components use only these tokens, so
	both themes stay consistent. <code>horizon-design/tokens</code> exports each one as data, for colours
	needed before any CSS loads: its hex, shown beside it, and its OKLCH value, shown when the hex is hovered.
</p>

<h2 class="mt-10 mb-3 text-xl font-bold">Colour tokens</h2>
<div class="grid grid-cols-2 gap-4">
	{#each themes as name (name)}
		<div
			data-theme={name}
			class="rounded-xl border border-border bg-background p-3 text-fg"
			data-testid="swatches-{name}"
		>
			<p class="mb-2 text-xs font-semibold text-muted">{themeNames[name]}</p>
			<div class="grid gap-1">
				{#each tokens as token (token)}
					<div class="flex items-center gap-2.5 text-xs">
						<span
							class="size-5 shrink-0 rounded-md border border-border-strong"
							style:background="var(--{token})"
						></span>
						<span class="font-mono">{token}</span>
						<span
							class="ml-auto font-mono text-muted select-text"
							title={tokenValues[name][token].oklch}
						>
							{tokenValues[name][token].hex}
						</span>
					</div>
				{/each}
			</div>
		</div>
	{/each}
</div>

<h2 class="mt-10 mb-3 text-xl font-bold">Type scale</h2>
<div class="grid gap-2 rounded-xl border border-border bg-surface p-5">
	{#each textSizes as size (size)}
		<div class="flex flex-wrap items-baseline gap-x-4">
			<span class="w-32 shrink-0 font-mono text-xs text-muted">{size}</span>
			<span class={size}>Build worlds with your friends</span>
		</div>
	{/each}
	<p class="mt-3 text-xs font-semibold text-muted">Marketing</p>
	{#each displaySizes as size (size)}
		<div class="flex flex-wrap items-baseline gap-x-4">
			<span class="w-32 shrink-0 font-mono text-xs text-muted">{size}</span>
			<span class="{size} font-bold">Play together</span>
		</div>
	{/each}
</div>

<h2 class="mt-10 mb-3 text-xl font-bold">Radius and elevation</h2>
<div class="flex flex-wrap gap-4">
	{#each radii as radius (radius)}
		<div class="grid size-20 place-items-center border border-border-strong bg-surface {radius}">
			<span class="font-mono text-xs text-muted">{radius}</span>
		</div>
	{/each}
</div>
<div class="mt-4 flex flex-wrap gap-4">
	{#each shadows as shadow (shadow)}
		<div class="grid h-20 w-40 place-items-center rounded-lg bg-raised {shadow}">
			<span class="font-mono text-xs text-muted">{shadow}</span>
		</div>
	{/each}
</div>

<h2 class="mt-10 mb-3 text-xl font-bold">Animations</h2>
<p class="mb-3 max-w-2xl text-fg-2">
	Elements enter, leave, open and close with these utilities, in 0.15 to 0.32 s. With reduced motion
	every animation ends at once, except a spinner's slow turn. Press one to play it.
</p>
<div class="grid gap-2 sm:grid-cols-2" data-testid="animations">
	{#each animations as animation (animation.name)}
		<button
			type="button"
			class="flex items-center gap-3 rounded-lg border border-border bg-surface bg-linear-to-r from-transparent to-transparent p-3 text-left transition-colors hover:from-hover hover:to-hover"
			data-animation={animation.name}
			onclick={() => (plays[animation.name] = (plays[animation.name] ?? 0) + 1)}
		>
			<span
				class="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md bg-sunken"
				aria-hidden="true"
			>
				{#key plays[animation.name]}
					<span
						class={[
							'size-6 rounded-sm bg-primary',
							plays[animation.name] && [
								animation.name,
								animation.exit && '[animation-fill-mode:forwards]'
							]
						]}
						style:--height="1.5rem"
						data-slot="animation-demo"
					></span>
				{/key}
			</span>
			<span class="grid gap-0.5">
				<span class="font-mono text-xs">{animation.name}</span>
				<span class="text-xs text-muted">{animation.use}</span>
			</span>
		</button>
	{/each}
</div>

<h2 class="mt-10 mb-3 text-xl font-bold">Page motion</h2>
<p class="mb-3 max-w-2xl text-fg-2">
	Switching themes crossfades the whole page; navigating slides the screen in the direction of
	travel (0.32 s each). Both are skipped when the system asks for reduced motion.
</p>
<div class="flex flex-wrap items-center gap-2">
	<Button onclick={() => theme.set(theme.resolved === 'dark' ? 'light' : 'dark')}>
		Crossfade to {theme.resolved === 'dark' ? 'light' : 'dark'}
	</Button>
	<Button onclick={() => slideDemo('backward')}>Slide back</Button>
	<Button onclick={() => slideDemo('forward')}>Slide forward</Button>
	<Button onclick={() => slideDemo('up')}>Slide up</Button>
	<Button onclick={() => slideDemo('down')}>Slide down</Button>
	<span class="text-sm text-muted">Screen {slideStep}</span>
</div>
