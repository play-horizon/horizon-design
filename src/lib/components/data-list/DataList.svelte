<!--
@component
A list of label and value pairs, such as the details of a game. The labels form one column, as
wide as the longest label up to half the list, so the values line up whatever the labels' length;
a long label or value wraps.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';

	interface DataListItem {
		/** The label, unique in the list. */
		label: string;
		/** The value: text, or a snippet such as a badge. */
		value: string | Snippet;
	}

	let {
		items = [],
		class: className = '',
		...rest
	}: {
		/** The pairs, in order. */
		items?: DataListItem[];
		/** Classes merged onto the list. */
		class?: string;
		/** Other attributes of the list. */
		[key: string]: unknown;
	} = $props();

	function isSnippet(value: string | Snippet): value is Snippet {
		return typeof value === 'function';
	}
</script>

<!-- One grid for every row (each row's box is dropped, `contents`), so the labels share a column. -->
<dl
	class={cn('grid grid-cols-[fit-content(50%)_minmax(0,1fr)] gap-x-4 gap-y-3', className)}
	data-slot="data-list"
	{...rest}
>
	{#each items as item (item.label)}
		<div class="contents" data-slot="data-list-item">
			<dt class="min-w-28 text-sm font-medium wrap-anywhere text-muted" data-slot="data-list-label">
				{item.label}
			</dt>
			<dd class="min-w-0 text-sm font-medium wrap-anywhere text-fg" data-slot="data-list-value">
				{#if isSnippet(item.value)}
					{@render item.value()}
				{:else}
					{item.value}
				{/if}
			</dd>
		</div>
	{/each}
</dl>
