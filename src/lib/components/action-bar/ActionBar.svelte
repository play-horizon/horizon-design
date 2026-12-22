<!--
@component
A floating bar of actions at the bottom of the window, for the current selection: a `toolbar`
named by `label`. It stays 1 rem from the window's sides (never wider than the window less 2 rem)
and 1.5 rem above its bottom, plus the safe area (a phone's home indicator) and the edges
the app reserves (`--overlay-inset-bottom` and the other three). Its actions keep their
size; a selection text ("3 games selected") sits in a `min-w-0 truncate` span, so it is the part
cut short when the bar runs out of room. The bar is one stop of the Tab order, as the ARIA toolbar
pattern asks: Tab reaches the action that had the focus last (the first one at first), the left
and right arrow keys move between its actions (wrapping at the ends), Home and End to the first
and the last; a field in the bar keeps its arrow keys.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { rovingFocus } from './roving-focus';

	let {
		label,
		class: className = '',
		children,
		...rest
	}: {
		/** The bar's accessible name, such as "Selection actions". */
		label: string;
		/** Classes merged onto the bar. */
		class?: string;
		/** The actions: buttons (or links and fields), with `ActionBarSeparator`s between groups. */
		children?: Snippet;
		/** Other attributes of the bar. */
		[key: string]: unknown;
	} = $props();
</script>

<div
	role="toolbar"
	aria-label={label}
	class={cn(
		'fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom)+var(--overlay-inset-bottom))] left-[calc(50%+(var(--overlay-inset-left)-var(--overlay-inset-right))/2)] z-30 flex max-w-[calc(100vw-2rem-var(--overlay-inset-left)-var(--overlay-inset-right))] -translate-x-1/2 items-center gap-1 rounded-xl border border-border bg-raised p-1.5 shadow-lg',
		className
	)}
	data-slot="action-bar"
	{...rest}
	{@attach rovingFocus}
>
	{@render children?.()}
</div>
