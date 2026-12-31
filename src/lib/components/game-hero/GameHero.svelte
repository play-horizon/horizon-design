<!--
@component
The top of a page about a game: its 16:9 thumbnail over the whole width, fading into the page at the
bottom, and at its bottom left the name (on up to two lines), a `byline` (the creator), the game's
`tags` and the page's own content (the description, Play). An `aside` sits at the bottom right, or
under the rest when the two don't fit side by side, and a `top` slot at the top left (Back). The hero
is 30 rem high at least, or as `class` says (`min-h-dvh`), and grows with its content.

Its text is readable over any picture: a veil of the page's colour rises from the bottom, over the whole
width, and falls evenly to nothing above the text (`veil-rise`), and the name has a soft shadow. Write the text in `text-fg` or
`text-fg-2`, and the aside's in `text-fg`: `text-muted` and the coloured texts are too quiet for a
veil. The `control` and `stretched` focus rings in it (`focusRing`) lie between two bands of the
page's colour, so they show there too. The name's size follows the hero's own width, and a long name
is smaller, so its two lines hold more of it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';

	let {
		name,
		headingLevel = 1,
		href,
		thumbnail,
		byline,
		tags,
		top,
		aside,
		children,
		class: className = ''
	}: {
		/** The game's name, a heading. */
		name: string;
		/** The name's heading level: 1 on the game's own page, 2 under a page's title. */
		headingLevel?: 1 | 2;
		/** Where the name leads, already resolved, on a page that isn't the game's: its page. */
		href?: string;
		/** The 16:9 thumbnail's URL. */
		thumbnail?: string;
		/** The line under the name: the creator. */
		byline?: Snippet;
		/** The game's tags, next to the byline, as plain text ("parkour · platformer"), never badges. */
		tags?: Snippet;
		/** Drawn at the top left, such as a Back button. */
		top?: Snippet;
		/** Drawn at the bottom right, such as other games. */
		aside?: Snippet;
		/** Under the byline: the description, the actions, the game's figures. */
		children?: Snippet;
		/** Classes merged onto the hero, such as its height. */
		class?: ClassValue | null;
	} = $props();

	/** Whether the name is too long for two lines of the larger sizes, about 13 letters each. */
	const isLong = $derived([...name].length > 26);
</script>

{#snippet clampedName()}
	<!-- The clamp cuts what passes the last line's box, which ends above the foot of a "g": the padding
	     shows it, too small for the top of a third line. Inside the link, it leaves the link's focus ring
	     and hit area whole. The shadow is a filter, which the clamp doesn't cut as it does a text shadow. -->
	<span class="line-clamp-2 pb-[0.09em] drop-shadow-[0_0.05em_0.12em_var(--art-shadow)]">
		{name}
	</span>
{/snippet}

<!-- Sized by its own width (a container), not the window's. -->
<header
	class={cn(
		'@container relative isolate grid min-h-120 grid-cols-1 overflow-clip bg-background [--focus-ring-band:var(--background)]',
		className
	)}
	data-slot="game-hero"
>
	{#if thumbnail}
		<!-- A hero wider than the picture cuts more of its bottom, which the text covers, than of its top. -->
		<img
			src={thumbnail}
			alt=""
			class="absolute inset-0 -z-2 size-full object-cover object-[50%_30%]"
		/>
	{/if}
	<!-- A smaller name, or one with no line for the byline and the tags, leaves the text under it nearer the
	     top of the block, where the veil is lighter: it is lifted there. -->
	<div
		class={[
			'flex flex-col gap-8 px-4 py-4 [--veil-foot:--spacing(4)] @lg:px-6 @4xl:px-10 @4xl:pb-10 @4xl:[--veil-foot:--spacing(10)]',
			byline || tags
				? '[--veil-lift:5rem] @4xl:[--veil-lift:3.5rem] @6xl:[--veil-lift:0rem]'
				: '[--veil-lift:7.5rem] @4xl:[--veil-lift:4rem] @6xl:[--veil-lift:2.5rem]'
		]}
	>
		{#if top}
			<div class="flex">{@render top()}</div>
		{/if}
		<div class="veil-rise mt-auto flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
			<div class="w-130 max-w-full min-w-0 @6xl:w-150" data-slot="game-hero-text">
				<svelte:element
					this={`h${headingLevel}`}
					class={[
						// Takes back the padding under the name (below).
						'-mb-[0.09em] leading-[1.15] font-bold wrap-break-word text-fg',
						isLong
							? 'text-2xl @lg:text-3xl @4xl:text-4xl @6xl:text-display-sm'
							: 'text-3xl @lg:text-4xl @4xl:text-display @6xl:text-display-lg'
					]}
				>
					{#if href}
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the app passes an href it has already resolved -->
						<a
							{href}
							class={[
								'hit-area block w-fit max-w-full rounded-sm hover:underline',
								focusRing.control
							]}
						>
							{@render clampedName()}
						</a>
					{:else}
						{@render clampedName()}
					{/if}
				</svelte:element>
				{#if byline || tags}
					<div
						class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-base font-semibold text-fg @4xl:mt-3 @4xl:text-lg"
						data-slot="game-hero-byline"
					>
						{#if byline}
							<div class="flex min-w-0 items-center gap-1.5">{@render byline()}</div>
						{/if}
						{#if tags}
							<div class="flex flex-wrap gap-1.5">{@render tags()}</div>
						{/if}
					</div>
				{/if}
				{#if children}
					<div class="mt-5 @4xl:mt-6">{@render children()}</div>
				{/if}
			</div>
			{#if aside}
				<div class="max-w-full min-w-0" data-slot="game-hero-aside">
					{@render aside()}
				</div>
			{/if}
		</div>
	</div>
</header>
