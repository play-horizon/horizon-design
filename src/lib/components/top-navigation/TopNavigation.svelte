<!--
@component
An interface's main navigation as a pill that floats over the page, at the top of a wide window:
`label` names it among the page's navigation landmarks, and the current page's item (`active`) is
filled with the text colour. It is `floating` (frosted, readable over any picture); the app places
it, usually centred. The pill never outgrows its container: short of room, in a narrow window or
with larger text, its items scroll sideways, the current page's in view. On a phone, use
`BottomNavigation`; in a header with a surface of its own, `NavLink`s.
-->
<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';

	interface NavItem {
		/** The item's text, unique in the bar. */
		label: string;
		/** Where the item leads, already resolved by the app. */
		href: string;
		/** Marks the item of the current page: filled, and `aria-current`. */
		active?: boolean;
	}

	let {
		items,
		label,
		class: className = '',
		...rest
	}: {
		/** The items, in order. */
		items: readonly NavItem[];
		/** The bar's accessible name, such as "Main". */
		label: string;
		/** Classes merged onto the bar, such as its place in the window. */
		class?: ClassValue | null;
		/** Other attributes of the bar. */
		[key: string]: unknown;
	} = $props();

	/** Scrolls the bar, never the page, so the item sits in its middle. */
	function centreInBar(item: HTMLAnchorElement) {
		const bar = item.closest('nav');
		if (bar) bar.scrollLeft = item.offsetLeft - (bar.clientWidth - item.offsetWidth) / 2;
	}
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the app passes hrefs it has already resolved -->

<nav
	class={cn(
		'relative flex h-12 w-fit max-w-full scrollbar-none items-center gap-0.5 overflow-x-auto floating rounded-full px-1.5 touch:h-14',
		className
	)}
	aria-label={label}
	data-slot="top-navigation"
	{...rest}
>
	{#each items as item (item.label)}
		<a
			href={item.href}
			class={cn(
				'hit-area flex h-9 shrink-0 items-center rounded-full px-4.5 text-md whitespace-nowrap transition-colors',
				focusRing.control,
				item.active
					? 'bg-fg font-semibold text-background'
					: 'text-fg-2 hover:bg-hover hover:text-fg'
			)}
			aria-current={item.active ? 'page' : undefined}
			data-slot="top-navigation-item"
			{@attach item.active && centreInBar}
		>
			{item.label}
		</a>
	{/each}
</nav>
