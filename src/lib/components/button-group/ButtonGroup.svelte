<!--
@component
Groups buttons into one connected row or column. A column is as wide as its widest button, and
gives every button that width. A focused button is raised above its neighbours, so its focus ring
isn't painted over. Under the touch density, every button is more than 48 px along the group (wide
in a row, tall in a column), so no button's hit area reaches over its neighbour.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';

	let {
		class: className = '',
		orientation = 'horizontal',
		children,
		...rest
	}: {
		/** Classes merged onto the group. */
		class?: string;
		/** A row, or a column of buttons of one width (the widest button's). */
		orientation?: 'horizontal' | 'vertical';
		/** The buttons, direct children of the group. */
		children?: Snippet;
		/** Other attributes of the group, such as `aria-label`. */
		[key: string]: unknown;
	} = $props();

	// The next button paints over the previous one's ring, which extends past its box: a focused
	// button is lifted above the others. Under the touch density, a joined button, which lacks one
	// border, is a touch target and a pixel along the group: what lies inside its border is then a
	// touch target, so its hit area, centred there, stays inside its box and never covers its
	// neighbour.
	const base = 'flex [&>*]:relative [&>*:focus-visible]:z-10';

	const orientations: Record<'horizontal' | 'vertical', string> = {
		horizontal:
			'flex-row items-center touch:[&>button]:min-w-[calc(var(--spacing-touch-target)+1px)] [&>button:not(:first-child)]:rounded-l-none [&>button:not(:last-child)]:rounded-r-none [&>button:not(:first-child)]:border-l-0',
		vertical:
			'w-fit flex-col items-stretch touch:[&>button]:min-h-[calc(var(--spacing-touch-target)+1px)] [&>button:not(:first-child)]:rounded-t-none [&>button:not(:last-child)]:rounded-b-none [&>button:not(:first-child)]:border-t-0'
	};
</script>

<div
	class={cn(base, orientations[orientation], className)}
	role="group"
	data-slot="button-group"
	data-orientation={orientation}
	{...rest}
>
	{@render children?.()}
</div>
