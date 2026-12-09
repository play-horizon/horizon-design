<!--
@component
Test fixture of `HoverCard` with the app's own trigger (`asTrigger`): a link to a title's page,
with an id of its own when `linkId` is given, opening a preview after the given delays, beside a
button the keyboard can leave the link for.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import HoverCard from './HoverCard.svelte';

	let {
		linkId,
		ids,
		openDelay,
		focusOpenDelay
	}: {
		/** The link's own id. */
		linkId?: string;
		/** The card's `ids`, with the content's. */
		ids?: ComponentProps<typeof HoverCard>['ids'];
		/** The card's `openDelay`. */
		openDelay?: number;
		/** The card's `focusOpenDelay`. */
		focusOpenDelay?: number;
	} = $props();
</script>

<HoverCard ids={{ content: 'preview', ...ids }} {openDelay} {focusOpenDelay}>
	{#snippet asTrigger(props)}
		<a href="/titles/27205" id={linkId} {...props}>Skyline Rush</a>
	{/snippet}
	<p>Race across rooftops.</p>
</HoverCard>
<button type="button">Next</button>
