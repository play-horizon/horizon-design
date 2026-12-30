<!--
@component
A row or a column of tools (icon buttons, toggles, short fields), a `toolbar` named by `label`.
`floating` draws it as a capsule over content, such as a picture, a map or a live view: an opaque
raised surface with a border and a shadow, small enough to leave the view free; place it with
`class`. Without it, the tools sit on the surface around them. `ToolbarSeparator` divides groups. A
row never outgrows its container: past its width it wraps, so no tool is out of reach in a narrow
view or with larger text. The bar is one stop of the Tab order, as the ARIA toolbar pattern asks:
Tab reaches the tool that had the focus last (the first one at first), the arrow keys along the bar
move between its tools (wrapping at the ends), Home and End to the first and the last; a field in
the bar keeps its arrow keys.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { rovingFocus, type ToolbarOrientation } from './roving-focus';
	import { setToolbarContext } from './toolbar-context';

	let {
		label,
		orientation = 'horizontal',
		floating = false,
		class: className = '',
		children,
		...rest
	}: {
		/** The bar's accessible name, such as "Transform tools". */
		label: string;
		/** A row (its arrow keys Left and Right) or a column (Up and Down). */
		orientation?: ToolbarOrientation;
		/** Draws the capsule that lifts the tools off the content behind them. */
		floating?: boolean;
		/** Classes merged onto the bar, such as its place over a view. */
		class?: ClassValue | null;
		/** The tools, with `ToolbarSeparator`s between groups. */
		children?: Snippet;
		/** Other attributes of the bar. */
		[key: string]: unknown;
	} = $props();

	setToolbarContext({
		get orientation() {
			return orientation;
		}
	});
</script>

<div
	role="toolbar"
	aria-label={label}
	aria-orientation={orientation}
	class={cn(
		'flex h-fit w-fit max-w-full items-center gap-0.5',
		orientation === 'vertical' ? 'flex-col' : 'flex-wrap',
		floating && 'rounded-lg border border-border bg-raised p-1 shadow-md',
		className
	)}
	data-slot="toolbar"
	{...rest}
	{@attach rovingFocus(orientation)}
>
	{@render children?.()}
</div>
