<!--
@component
A titled group of examples on a docs page that isn't a `Card`: for examples that are cards (or
card-like boxes) themselves, which a card must not hold. A hairline above it divides it from what
comes before.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		description,
		children
	}: {
		/** The section's title, at the level of the example cards' titles. */
		title: string;
		/** A line under the title. */
		description?: string;
		/** The examples. */
		children: Snippet;
	} = $props();
</script>

<section class="grid gap-3 border-t border-border pt-4" data-slot="example-section">
	<div class="grid gap-1">
		<h3 class="text-md font-bold">{title}</h3>
		{#if description}
			<p class="text-sm text-muted">{description}</p>
		{/if}
	</div>
	{@render children()}
</section>
