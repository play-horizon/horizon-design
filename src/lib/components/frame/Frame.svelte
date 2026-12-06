<!--
@component
A window-like frame around content, such as a code sample or a screenshot: a bordered surface
with, when `title` is set, a title bar: the title at its start and three window controls at its
end, where Windows and Linux put them (the close control, red, last). The content scrolls in a
`ScrollArea`, a region named by `label`, or by `title` when there is no `label`, which keyboard
users reach while the content overflows; a frame without a title takes a `label`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import ScrollArea from '../scroll-area/ScrollArea.svelte';
	import { cn } from '#lib/utils.js';

	/** The name of the scrolling content: the title, or a label when there is no title. */
	type Naming =
		| {
				/** The title bar's text, such as a file name; it also names the scrolling content. */
				title: string;
				/** The scrolling content's name, translated, when it should differ from the title. */
				label?: string;
		  }
		| {
				/** No title bar. */
				title?: undefined;
				/**
				 * The scrolling content's name, translated, such as "Code sample": the content is a
				 * region of that name, which keyboard users reach while it overflows.
				 */
				label: string;
		  };

	let {
		class: className = '',
		title = '',
		label,
		children,
		...rest
	}: Naming & {
		/** Classes merged onto the frame. */
		class?: string;
		/** The framed content, which scrolls when the frame is smaller than it. */
		children?: Snippet;
		/** Other attributes of the frame. */
		[key: string]: unknown;
	} = $props();
</script>

<div
	class={cn(
		'flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm',
		className
	)}
	data-slot="frame"
	{...rest}
>
	{#if title}
		<div
			class="flex items-center gap-2 border-b border-border bg-hover px-4 py-2.5"
			data-slot="frame-title-bar"
		>
			<span class="min-w-0 flex-1 truncate text-xs text-muted">{title}</span>
			<div class="flex items-center gap-1.5" aria-hidden="true" data-slot="frame-controls">
				<span class="size-3 rounded-full bg-success/60"></span>
				<span class="size-3 rounded-full bg-warning/60"></span>
				<span class="size-3 rounded-full bg-danger/60"></span>
			</div>
		</div>
	{/if}
	<ScrollArea class="min-h-0 flex-1" label={label || title}>
		{@render children?.()}
	</ScrollArea>
</div>
