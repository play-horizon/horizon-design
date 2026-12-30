<!--
@component
A floating bar of actions at the bottom of the window, for the current selection: a `Toolbar` named
by `label`, whose `ToolbarSeparator` divides its groups. It stays 1 rem from the window's sides (never wider than the window less 2 rem)
and 1.5 rem above its bottom, plus the safe area (a phone's home indicator) and the edges
the app reserves (`--overlay-inset-bottom` and the other three). Its actions keep their
size; a selection text ("3 games selected") sits in a `min-w-0 truncate` span, so it is the part
cut short when the bar runs out of room. Its keyboard is `Toolbar`'s.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import Toolbar from '../toolbar/Toolbar.svelte';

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
		/** The actions: buttons (or links and fields), with `ToolbarSeparator`s between groups. */
		children?: Snippet;
		/** Other attributes of the bar. */
		[key: string]: unknown;
	} = $props();
</script>

<Toolbar
	{label}
	floating
	class={cn(
		'fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom)+var(--overlay-inset-bottom))] left-[calc(50%+(var(--overlay-inset-left)-var(--overlay-inset-right))/2)] z-30 max-w-[calc(100vw-2rem-var(--overlay-inset-left)-var(--overlay-inset-right))] -translate-x-1/2 flex-nowrap gap-1 rounded-xl p-1.5 shadow-lg',
		className
	)}
	data-slot="action-bar"
	{...rest}
>
	{@render children?.()}
</Toolbar>
