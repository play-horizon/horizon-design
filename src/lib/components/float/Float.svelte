<!--
@component
Pins its content at a corner or the bottom centre of the window, over the page, such as floating
action buttons; several children stack in a column, aligned to that side. It keeps 1.5 rem from
the window's edges, measured from the device's safe area (clear of a notch or a home indicator) and
from the edges the app reserves (`--overlay-inset-top` and the other three).

It stacks above a `BottomNavigation` (z-index 30, the bar's 20, as `ActionBar`), and below the
popovers and dialogs: on a page with the bar, a class such as `bottom-24` lifts a bottom position
over the bar, which the content would otherwise cover.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';

	type Position = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'bottom-center';

	let {
		class: className = '',
		position = 'bottom-right',
		children,
		...rest
	}: {
		/** Classes merged onto the container. */
		class?: string;
		/** Where the content is pinned. */
		position?: Position;
		/** The floating content, such as a `Button`. */
		children?: Snippet;
		/** Other attributes of the container. */
		[key: string]: unknown;
	} = $props();

	const positions: Record<Position, string> = {
		'bottom-right':
			'bottom-[calc(1.5rem+env(safe-area-inset-bottom)+var(--overlay-inset-bottom))] right-[calc(1.5rem+env(safe-area-inset-right)+var(--overlay-inset-right))] items-end',
		'bottom-left':
			'bottom-[calc(1.5rem+env(safe-area-inset-bottom)+var(--overlay-inset-bottom))] left-[calc(1.5rem+env(safe-area-inset-left)+var(--overlay-inset-left))] items-start',
		'top-right':
			'top-[calc(1.5rem+env(safe-area-inset-top)+var(--overlay-inset-top))] right-[calc(1.5rem+env(safe-area-inset-right)+var(--overlay-inset-right))] items-end',
		'top-left':
			'top-[calc(1.5rem+env(safe-area-inset-top)+var(--overlay-inset-top))] left-[calc(1.5rem+env(safe-area-inset-left)+var(--overlay-inset-left))] items-start',
		'bottom-center':
			'bottom-[calc(1.5rem+env(safe-area-inset-bottom)+var(--overlay-inset-bottom))] left-[calc(50%+(var(--overlay-inset-left)-var(--overlay-inset-right))/2)] -translate-x-1/2 items-center'
	};
</script>

<div
	class={cn('fixed z-30 flex flex-col gap-2', positions[position], className)}
	data-slot="float"
	{...rest}
>
	{@render children?.()}
</div>
