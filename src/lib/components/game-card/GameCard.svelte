<!--
@component
A game in a list: its 16:9 thumbnail and its name. It is interactive only when given something to
do: with `href`, the name is a link; with `onclick`, a button; either covers the whole card (a lift
under the pointer and under the keyboard's focus, the focus ring), while controls drawn on it
(`action`, `corner`) stay their own buttons. With neither, it is a plain display: no hover, no
focus. A long name truncates on one line; the card keeps the width its container gives it.

- `default`: the art, then the name and a `meta` line (tags, status) under it; `overlay` draws
  at the art's top left (a `PlayerCount`), `corner` at its top right (an `AvatarStack`).
- `feature` (Continue playing): a larger card with the square `icon`, the name and the `meta`
  line drawn over the bottom of the art, and an `action` (Play) at its bottom right.

Its images load as they come near the view, so a long list loads those looked at. The art carries
the colour; without a thumbnail, a game icon stands in on the sunken fill, apart from the page in
both themes.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import MingcuteGame2Line from '~icons/mingcute/game-2-line';

	let {
		name,
		href,
		onclick,
		thumbnail,
		icon,
		variant = 'default',
		overlay,
		corner,
		meta,
		action,
		class: className = ''
	}: {
		/** The game's name: the card's link or button text. */
		name: string;
		/** Where the card leads, already resolved: its name is a link. */
		href?: string;
		/** Called when the card is chosen, when it has no `href`: its name is a button. */
		onclick?: () => void;
		/** The 16:9 thumbnail's URL; without it, the art shows a game icon. */
		thumbnail?: string;
		/** The square icon's URL, shown by the `feature` variant. */
		icon?: string;
		/** `default` for lists, `feature` for the larger Continue playing card. */
		variant?: 'default' | 'feature';
		/** Drawn at the art's top left, such as a `PlayerCount`. */
		overlay?: Snippet;
		/** Drawn at the art's top right, such as an `AvatarStack`. */
		corner?: Snippet;
		/** The line under the name: tags, status, last played. */
		meta?: Snippet;
		/** A control on the card, such as Play (the `feature` variant). */
		action?: Snippet;
		/** Classes merged onto the card. */
		class?: string;
	} = $props();

	const interactive = $derived(Boolean(href || onclick));
	// Only when the card leads somewhere, the art (the whole card, for `feature`) lifts under the
	// pointer and under the keyboard's focus alike, and, where the app turns the focus lift on,
	// the card takes `--focus-lift-scale` while focused. The `feature` card is its own group, so it
	// lifts by its own hover and focus.
	const lift = $derived.by(() => {
		if (!interactive) return '';
		if (variant === 'feature') {
			return 'hover:-translate-y-0.5 hover:shadow-md has-focus-visible:-translate-y-0.5 has-focus-visible:shadow-md';
		}
		return 'group-hover:-translate-y-0.5 group-hover:shadow-md group-has-focus-visible:-translate-y-0.5 group-has-focus-visible:shadow-md';
	});
	const focusLift = $derived(
		interactive && 'focus-lift:has-focus-visible:[scale:var(--focus-lift-scale)]'
	);
	// The link's ::after covers the card, so a click anywhere follows it; focus rings the card.
	const stretched = cn(
		'after:absolute after:inset-0 after:z-1 after:rounded-lg',
		focusRing.stretched
	);
</script>

{#snippet title(extra: string)}
	{#if href}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the app passes an href it has already resolved -->
		<a {href} class={cn(stretched, extra)}>{name}</a>
	{:else if onclick}
		<button type="button" class={cn(stretched, 'text-left', extra)} {onclick}>{name}</button>
	{:else}
		<span class={extra}>{name}</span>
	{/if}
{/snippet}

{#if variant === 'feature'}
	<!-- The card itself is the link's containing block and clips nothing, so the focus ring drawn
	     around it shows; the art inside clips itself. -->
	<div
		class={cn(
			'group relative min-w-0 rounded-lg shadow-sm transition-[translate,scale,box-shadow] duration-200 ease-standard',
			lift,
			focusLift,
			className
		)}
		data-slot="game-card"
		data-variant="feature"
		data-interactive={interactive || undefined}
	>
		<!-- The art, its scrim and the name bar share one grid cell, its one column no wider than
		     the card, so a long name truncates instead of widening it. -->
		<div
			class="grid aspect-video grid-cols-[minmax(0,1fr)] overflow-hidden rounded-lg bg-sunken"
			data-slot="game-card-art"
		>
			{#if thumbnail}
				<img
					loading="lazy"
					src={thumbnail}
					alt=""
					class="col-start-1 row-start-1 size-full object-cover"
				/>
			{:else}
				<MingcuteGame2Line
					class="col-start-1 row-start-1 size-8 place-self-center text-faint"
					aria-hidden="true"
				/>
			{/if}
			<div
				class="col-start-1 row-start-1 h-2/3 self-end bg-linear-to-t from-art-scrim to-transparent"
			></div>
			<div class="col-start-1 row-start-1 flex items-end gap-2.5 self-end p-3">
				{#if icon}
					<img
						loading="lazy"
						src={icon}
						alt=""
						class="size-9 shrink-0 rounded-[22%] object-cover ring-1 ring-on-art/70"
					/>
				{/if}
				<div class="min-w-0 flex-1 text-on-art">
					{@render title('block w-full truncate text-md font-bold')}
					{#if meta}
						<div class="truncate text-xs opacity-85">{@render meta()}</div>
					{/if}
				</div>
				{#if action}
					<div class="relative z-2 shrink-0">{@render action()}</div>
				{/if}
			</div>
		</div>
	</div>
{:else}
	<div
		class={cn(
			'group relative grid min-w-0 content-start gap-2 transition-[scale] duration-200 ease-standard',
			focusLift,
			className
		)}
		data-slot="game-card"
		data-variant="default"
		data-interactive={interactive || undefined}
	>
		<div
			class={cn(
				'relative aspect-video overflow-hidden rounded-lg bg-sunken shadow-sm transition-[translate,box-shadow] duration-200 ease-standard',
				lift
			)}
			data-slot="game-card-art"
		>
			{#if thumbnail}
				<img
					loading="lazy"
					src={thumbnail}
					alt=""
					class="absolute inset-0 size-full object-cover"
				/>
			{:else}
				<MingcuteGame2Line class="absolute inset-0 m-auto size-8 text-faint" aria-hidden="true" />
			{/if}
			{#if overlay}
				<div class="absolute top-2 left-2 z-2">{@render overlay()}</div>
			{/if}
			{#if corner}
				<div class="absolute top-2 right-2 z-2">{@render corner()}</div>
			{/if}
		</div>
		<div class="min-w-0">
			{@render title('block w-full truncate text-base font-semibold text-fg')}
			{#if meta}
				<div class="relative z-2 mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted">
					{@render meta()}
				</div>
			{/if}
		</div>
		{#if action}
			<div class="relative z-2">{@render action()}</div>
		{/if}
	</div>
{/if}
