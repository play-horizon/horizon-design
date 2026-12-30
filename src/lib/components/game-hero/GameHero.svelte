<!--
@component
The top of a page about a game: its 16:9 thumbnail over the whole width, fading into the page at the
bottom, and at its bottom left the name (on up to two lines), a `byline` (the creator), the game's
`tags` and the page's own content (the description, Play). An `aside` sits at the bottom right, or
under the rest when the two don't fit side by side, and a `top` slot at the top left (Back). The hero
is 30 rem high at least, or as `class` says (`min-h-dvh`), and grows with its content.

Its text is readable over any picture: a veil of the page's colour lies behind each block, as large
as the block, and fades out beyond it. Write it in `text-fg` or `text-fg-2`: `text-muted` and the
coloured texts are too quiet for a veil. The name's size follows the hero's own width.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { cn } from '#lib/utils.js';

	let {
		name,
		headingLevel = 1,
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
		/** The 16:9 thumbnail's URL. */
		thumbnail?: string;
		/** The line under the name: the creator. */
		byline?: Snippet;
		/** The game's tags, next to the byline, as plain text ("obby · platformer"), never badges. */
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
</script>

<!-- Sized by its own width (a container), not the window's. -->
<header
	class={cn(
		'@container relative isolate grid min-h-120 grid-cols-1 overflow-clip bg-background',
		className
	)}
	data-slot="game-hero"
>
	{#if thumbnail}
		<img src={thumbnail} alt="" class="absolute inset-0 -z-2 size-full object-cover" />
	{/if}
	<div
		class="absolute inset-x-0 bottom-0 -z-2 h-1/4 bg-linear-to-t from-background to-transparent"
	></div>
	<div class="flex flex-col gap-8 px-4 py-4 @lg:px-6 @4xl:px-10 @4xl:pb-10">
		{#if top}
			<div class="flex">{@render top()}</div>
		{/if}
		<div class="mt-auto flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
			<div class="veil-start w-130 max-w-full min-w-0 @6xl:w-150" data-slot="game-hero-text">
				<svelte:element
					this={`h${headingLevel}`}
					class="line-clamp-2 text-3xl font-bold wrap-break-word text-fg @lg:text-4xl @4xl:text-display @6xl:text-display-lg"
				>
					{name}
				</svelte:element>
				{#if byline || tags}
					<div
						class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-fg-2 @4xl:mt-3 @4xl:text-lg"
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
				<div class="veil-end max-w-full min-w-0" data-slot="game-hero-aside">
					{@render aside()}
				</div>
			{/if}
		</div>
	</div>
</header>
