<!--
@component
An asset in a list (a store's listing, an entry of a user's or a game's assets): its square
thumbnail, its name, then its kind and a `meta` line in muted text (votes, the rig profile; a long
kind truncates before the meta does), and `actions` (an Add button). The thumbnail loads as it comes
near the view. Without one, `placeholder` (an icon of the kind) is drawn on a neutral fill.

It is interactive only when given something to do: with `href`, its name is a link; with `onclick`,
a button; with `selectable` too, a toggle whose pressed state is `selected`, for pickers. The link
or button then covers the whole card (pointer cursor, hover fill, Enter, and Space for a button,
and on keyboard focus the control ring around its border), and the links and controls of
the actions and the meta line stay their own. With none of them, it is a plain display.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { clicksTo, overLink } from '../link-overlay/over-link.js';
	import { focusRing } from '#lib/focus/focus-ring.js';

	let {
		name,
		kind,
		href,
		onclick,
		thumbnail,
		placeholder,
		meta,
		actions,
		selectable = false,
		selected = false,
		class: className = ''
	}: {
		/** The asset's name (its label in the list, or the listing's name). */
		name: string;
		/** The asset's kind, translated: "Mesh", "Texture"… */
		kind: string;
		/** Where the card leads. */
		href?: string;
		/** Called when the card is pressed, when it has no `href`. */
		onclick?: () => void;
		/** The square thumbnail's URL. */
		thumbnail?: string;
		/** Drawn instead of a thumbnail, such as the kind's icon. */
		placeholder?: Snippet;
		/** The line under the name. Its links and controls stay their own. */
		meta?: Snippet;
		/** Buttons of the card, such as Add to my assets. */
		actions?: Snippet;
		/** Makes the card a toggle, pressed while `selected`, for a picker; it needs `onclick`. */
		selectable?: boolean;
		/** Whether a `selectable` card is the chosen one. */
		selected?: boolean;
		/** Classes merged onto the card. */
		class?: string;
	} = $props();

	// The name's link or button stretches over the card, border included, so the whole card is
	// the target and the focus ring is drawn around its border.
	const stretched = cn(
		'cursor-pointer after:absolute after:-inset-px after:z-1 after:rounded-lg',
		focusRing.stretched
	);
	const interactive = $derived(Boolean(href || onclick));
	/** The name's link or button. */
	let link = $state<HTMLElement>();
	const toLink = $derived(interactive && clicksTo(() => link));
	const chosen = $derived(selectable && selected);
</script>

<div
	class={cn(
		'group relative grid min-w-0 content-start gap-2 rounded-lg border border-border bg-surface bg-linear-to-r from-transparent to-transparent p-2 transition-colors',
		interactive &&
			'hover:from-hover hover:to-hover focus-lift:has-focus-visible:[scale:var(--focus-lift-scale)]',
		chosen && 'border-primary-strong ring-3 ring-primary/20',
		className
	)}
	data-slot="asset-card"
	data-interactive={interactive || undefined}
>
	<div
		class="relative grid aspect-square place-items-center overflow-hidden rounded-md bg-sunken text-faint [&_svg]:size-8"
	>
		{#if thumbnail}
			<img loading="lazy" src={thumbnail} alt="" class="absolute inset-0 size-full object-cover" />
		{:else if placeholder}
			{@render placeholder()}
		{/if}
	</div>
	<div class="grid min-w-0 gap-1 px-0.5">
		{#if href}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the app passes an href it has already resolved -->
			<a bind:this={link} {href} class={cn(stretched, 'truncate text-sm font-semibold text-fg')}>
				{name}
			</a>
		{:else if onclick}
			<button
				bind:this={link}
				type="button"
				class={cn(stretched, 'truncate text-left text-sm font-semibold text-fg')}
				aria-pressed={selectable ? selected : undefined}
				{onclick}
			>
				{name}
			</button>
		{:else}
			<span class="truncate text-sm font-semibold text-fg">{name}</span>
		{/if}
		<!-- A long kind truncates first: the meta keeps its width, and truncates only when it is
		     wider than the card by itself. -->
		<div class="flex min-w-0 items-center gap-1.5 text-xs text-muted">
			<span class="min-w-0 truncate" data-slot="asset-card-kind">{kind}</span>
			{#if meta}
				<span aria-hidden="true">·</span>
				<span
					{@attach toLink}
					class={cn('max-w-full shrink-0 truncate', interactive && overLink)}
					data-slot="asset-card-meta"
				>
					{@render meta()}
				</span>
			{/if}
		</div>
	</div>
	{#if actions}
		<div
			{@attach toLink}
			class={cn('flex flex-wrap gap-1.5 px-0.5 pb-0.5', interactive && overLink)}
			data-slot="asset-card-actions"
		>
			{@render actions()}
		</div>
	{/if}
</div>
