<!--
@component
A game in a list: its 16:9 picture, with its name over the bottom, a `meta` line under the name (when
it was played, how many people play it) and, at the bottom right, an `end` (a count, or a control
such as Play). `overlay` draws at the picture's top left, `corner` at its top right (an
`AvatarStack`, a badge), `icon` beside the name. A caption keeps the text readable over any picture.
It is interactive only when given something to do: with `href`, the name is a link; with `onclick`,
a button; either covers the whole card (a lift under the pointer and under the keyboard's focus, the
focus ring), what the other parts draw included, while their links and controls stay their own. With
neither, it is a plain display: no hover, no focus. `current` rings the card of the game the page is
about. Both rings lie between two bands of the page's colour, so they show over any picture too. A long
name truncates on one line; the card keeps the width its container gives it, and its name is larger on
a wide one.

Its images load as they come near the view, so a long list loads those looked at. Without a
thumbnail, a game icon stands in on the sunken fill, apart from the page in both themes.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { clicksTo, overLink } from '../link-overlay/over-link.js';
	import MingcuteGame2Line from '~icons/mingcute/game-2-line';

	let {
		name,
		href,
		onclick,
		thumbnail,
		icon,
		current = false,
		overlay,
		corner,
		meta,
		end,
		class: className = ''
	}: {
		/** The game's name: the card's link or button text. */
		name: string;
		/** Where the card leads, already resolved: its name is a link. */
		href?: string;
		/** Called when the card is chosen, when it has no `href`: its name is a button. */
		onclick?: () => void;
		/** The 16:9 thumbnail's URL; without it, the card shows a game icon. */
		thumbnail?: string;
		/** The square icon's URL, beside the name. */
		icon?: string;
		/** Rings the card, whose game is the one the page shows, and marks its name `aria-current`. */
		current?: boolean;
		/** Drawn at the picture's top left, such as a `PlayerCount`. */
		overlay?: Snippet;
		/** Drawn at the picture's top right, such as an `AvatarStack`. */
		corner?: Snippet;
		/**
		 * The line under the name: last played, status, tags. Its links and controls stay their own;
		 * under the touch density, a link right in it is a 48 px target.
		 */
		meta?: Snippet;
		/** At the bottom right: a count, or a control such as Play. */
		end?: Snippet;
		/** Classes merged onto the card. */
		class?: ClassValue | null;
	} = $props();

	const interactive = $derived(Boolean(href || onclick));
	/** The name's link or button. */
	let link = $state<HTMLElement>();
	const toLink = $derived(interactive && clicksTo(() => link));
	// The meta line is a flex row, so a link right in it is an item of its own, not a link in running
	// text: under the touch density it takes the hit area of a small control (`hit-area`,
	// `density.css`).
	const linkHitArea =
		'touch:[:where(&>a)]:relative touch:[:where(&>a)]:before:absolute touch:[:where(&>a)]:before:top-1/2 touch:[:where(&>a)]:before:left-1/2 touch:[:where(&>a)]:before:size-full touch:[:where(&>a)]:before:min-h-touch-target touch:[:where(&>a)]:before:min-w-touch-target touch:[:where(&>a)]:before:-translate-1/2';
	const nameClass = 'block w-full truncate text-md font-semibold @3xs:text-lg/tight';
	// The link's ::before covers the card, so a click anywhere follows it. Its ::after rings the card
	// on focus, and lets every click through.
	const stretched = $derived(
		cn(
			'before:absolute before:inset-0 before:z-1 after:pointer-events-none after:absolute after:inset-0 after:z-3 after:rounded-xl',
			focusRing.stretched,
			// Clear of the ring the current card already has.
			current && 'after:-inset-1.5 after:rounded-2xl',
			nameClass
		)
	);
</script>

<!-- The card itself is the link's containing block and clips nothing, so the focus ring drawn around
     it shows; the art inside clips itself. Only when the card leads somewhere, it lifts under the
     pointer and under the keyboard's focus alike, and, where the app turns the focus lift on, takes
     `--focus-lift-scale` while focused. -->
<div
	class={cn(
		'@container relative min-w-0 rounded-xl shadow-sm transition-[translate,scale,box-shadow] duration-200 ease-standard [--focus-ring-band:var(--background)]',
		interactive &&
			'hover:-translate-y-0.5 hover:shadow-md has-focus-visible:-translate-y-0.5 has-focus-visible:shadow-md focus-lift:has-focus-visible:[scale:var(--focus-lift-scale)]',
		// The focus ring's band, outside this ring too.
		current &&
			'ring-3 ring-primary-strong ring-offset-3 ring-offset-background outline-2 outline-offset-6 outline-background',
		className
	)}
	data-slot="game-card"
	data-interactive={interactive || undefined}
	data-current={current || undefined}
>
	<!-- The picture and what lies on it share one grid cell, its one column no wider than the card, so
	     a long name truncates instead of widening it; with a large font, the card grows taller. -->
	<div
		class="grid aspect-video grid-cols-[minmax(0,1fr)] overflow-clip rounded-xl bg-sunken *:col-start-1 *:row-start-1"
		data-slot="game-card-art"
	>
		{#if thumbnail}
			<!-- No height of its own, which would set the cell's: it takes the cell's instead. -->
			<img loading="lazy" src={thumbnail} alt="" class="h-0 min-h-full w-full object-cover" />
		{:else}
			<MingcuteGame2Line class="size-8 place-self-center text-faint" aria-hidden="true" />
		{/if}
		{#if overlay || corner}
			<div
				{@attach toLink}
				class={cn(
					'flex items-start justify-between gap-2 self-start p-2.5',
					interactive && overLink
				)}
				data-slot="game-card-top"
			>
				<div class="min-w-0">{@render overlay?.()}</div>
				<div class="min-w-0">{@render corner?.()}</div>
			</div>
		{/if}
		<div
			class="flex items-end gap-2.5 self-end art-caption px-3.5 pb-3 touch:pb-4"
			data-slot="game-card-caption"
		>
			{#if icon}
				<img
					loading="lazy"
					src={icon}
					alt=""
					class="size-9 shrink-0 rounded-[22%] object-cover ring-1 ring-on-art/70"
				/>
			{/if}
			<div class="min-w-0 flex-1">
				{#if href}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the app passes an href it has already resolved -->
					<a bind:this={link} {href} class={stretched} aria-current={current || undefined}>
						{name}
					</a>
				{:else if onclick}
					<button
						bind:this={link}
						type="button"
						class={cn(stretched, 'text-left')}
						aria-current={current || undefined}
						{onclick}
					>
						{name}
					</button>
				{:else}
					<span class={nameClass} aria-current={current || undefined}>{name}</span>
				{/if}
				{#if meta}
					<div
						{@attach toLink}
						class={cn(
							'mt-0.5 flex min-w-0 items-center gap-1.5 text-sm',
							linkHitArea,
							interactive && overLink
						)}
						data-slot="game-card-meta"
					>
						{@render meta()}
					</div>
				{/if}
			</div>
			{#if end}
				<div
					{@attach toLink}
					class={cn('flex shrink-0 items-center text-sm tabular-nums', interactive && overLink)}
					data-slot="game-card-end"
				>
					{@render end()}
				</div>
			{/if}
		</div>
	</div>
</div>
