<!--
@component
Test fixture of `HoverCard` with the app's own trigger (`asTrigger`): a link to a title's page,
opening a preview after the given delays, beside a button the keyboard can leave the link for.
-->
<script lang="ts">
	import HoverCard from './HoverCard.svelte';

	let {
		openDelay,
		focusOpenDelay
	}: {
		/** The card's `openDelay`. */
		openDelay?: number;
		/** The card's `focusOpenDelay`. */
		focusOpenDelay?: number;
	} = $props();
</script>

<HoverCard ids={{ content: 'preview' }} {openDelay} {focusOpenDelay}>
	{#snippet asTrigger(props)}
		<a href="/titles/27205" {...props}>Skyline Rush</a>
	{/snippet}
	<p>Race across rooftops.</p>
</HoverCard>
<button type="button">Next</button>
