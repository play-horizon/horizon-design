<!--
@component
The draggable handle between two `SplitterPanel`s; arrow keys move it too. `label` names it. Its
line is 6 px thick, and a transparent band around it widens what a pointer can grab to 24 px, the
WCAG 2.5.8 minimum target, over the panels' edges (48 px under the touch density). Focused from the
keyboard, it draws the control focus ring outside its line.
-->
<script lang="ts">
	import { Splitter } from '@ark-ui/svelte';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';

	let {
		class: className = '',
		id,
		label,
		...rest
	}: {
		/** Classes added to the handle. */
		class?: string;
		/** The ids of the panels before and after it, as `before:after`. */
		id: `${string}:${string}`;
		/** The handle's accessible name, such as "Resize the sidebar". */
		label: string;
		/** Other props of Ark's `Splitter.ResizeTrigger`. */
		[key: string]: unknown;
	} = $props();
</script>

<Splitter.ResizeTrigger
	{id}
	class={cn(
		'relative z-10 flex touch-none items-center justify-center bg-border select-none before:absolute hover:bg-primary/50 active:bg-primary data-[orientation=horizontal]:w-1.5 data-[orientation=horizontal]:cursor-col-resize data-[orientation=horizontal]:before:-inset-x-2.25 data-[orientation=horizontal]:before:inset-y-0 data-[orientation=vertical]:h-1.5 data-[orientation=vertical]:w-full data-[orientation=vertical]:cursor-row-resize data-[orientation=vertical]:before:inset-x-0 data-[orientation=vertical]:before:-inset-y-2.25 data-[orientation=horizontal]:touch:before:-inset-x-[calc((var(--spacing-touch-target)-0.375rem)/2)] data-[orientation=vertical]:touch:before:-inset-y-[calc((var(--spacing-touch-target)-0.375rem)/2)]',
		focusRing.control,
		className
	)}
	aria-label={label}
	data-slot="splitter-resize-trigger"
	{...rest}
/>
