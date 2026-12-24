<!--
@component
A scrolling region with thin, themed scrollbars (Ark ScrollArea): a vertical one shown only while
the content is taller than the region, a horizontal one only while it is wider. A scrollbar keeps
8 px from the region's ends, so a rounded container's corners never cover its thumb. While the
content overflows either way, the viewport takes the keyboard focus, so the arrow keys scroll it
even when nothing inside is focusable; it is a region named by `label`, required. Its keyboard
focus ring is drawn 2 px inside it, where the region's own clipping can't hide it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ScrollArea } from '@ark-ui/svelte';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';

	let {
		class: className = '',
		innerClass = '',
		label,
		children,
		...rest
	}: {
		/**
		 * Classes added to the region; it needs a height, such as `h-52` or `size-full`. For content
		 * wider than it, its width mustn't follow that content: a grid or flex item on its way up
		 * takes `min-w-0`, or the region grows instead of scrolling.
		 */
		class?: string;
		/** Classes added to the content, inside the scrolling viewport. */
		innerClass?: string;
		/**
		 * The region's name, translated, such as "Players": the viewport is a region of that name,
		 * which keyboard users reach while it scrolls.
		 */
		label: string;
		/** The content that scrolls. */
		children?: Snippet;
		/** Other props of Ark's `ScrollArea.Root`. */
		[key: string]: unknown;
	} = $props();

	const thumbClass =
		'relative flex-1 rounded-full bg-border transition-colors group-data-dragging/scrollbar:bg-muted group-data-scrolling/scrollbar:bg-faint hover:bg-border-strong';
</script>

<ScrollArea.Root
	class={cn('relative overflow-hidden', className)}
	data-slot="scroll-area"
	{...rest}
>
	<ScrollArea.Context>
		{#snippet render(api)}
			<!-- In the tab order only while there is something to scroll: the keyboard can then scroll
			     it even when nothing inside takes the focus. Out of it otherwise, whatever Ark decides.
			     `relative`, so a visually hidden text in it scrolls with it rather than stretching
			     the root. -->
			<ScrollArea.Viewport
				tabindex={api().hasOverflowX || api().hasOverflowY ? 0 : -1}
				role="region"
				aria-label={label}
				class={cn(
					'relative size-full scrollbar-none rounded-[inherit] [&::-webkit-scrollbar]:hidden',
					// The row ring, inset: the root clips what overflows it, an outer ring included.
					focusRing.row
				)}
				data-slot="scroll-area-viewport"
			>
				<!-- Ark measures this element to size the thumb, so it grows with the content. -->
				<ScrollArea.Content class={cn('min-h-full', innerClass)}>
					{@render children?.()}
				</ScrollArea.Content>
			</ScrollArea.Viewport>
		{/snippet}
	</ScrollArea.Context>
	<ScrollArea.Scrollbar
		orientation="vertical"
		data-slot="scroll-area-scrollbar"
		class="group/scrollbar hidden w-2.5 touch-none border-l border-l-transparent px-px py-2 transition-colors select-none data-overflow-y:flex"
	>
		<ScrollArea.Thumb class={thumbClass} />
	</ScrollArea.Scrollbar>
	<ScrollArea.Scrollbar
		orientation="horizontal"
		data-slot="scroll-area-scrollbar"
		class="group/scrollbar hidden h-2.5 touch-none flex-col border-t border-t-transparent px-2 py-px transition-colors select-none data-overflow-x:flex"
	>
		<ScrollArea.Thumb class={thumbClass} />
	</ScrollArea.Scrollbar>
	<ScrollArea.Corner />
</ScrollArea.Root>
