<!--
@component
Test fixture of `Accordion.test.ts`: an `Accordion` whose first section's trigger shows its text
and whose second section's trigger shows only an icon, named by `triggerLabel`.
-->
<script lang="ts">
	import Accordion from './Accordion.svelte';
	import AccordionItem from './AccordionItem.svelte';
</script>

<Accordion>
	<AccordionItem value="text" trigger="Text trigger">Text content</AccordionItem>
	<AccordionItem value="icon" triggerLabel="Icon trigger">
		{#snippet triggerIcon()}
			<svg aria-hidden="true"></svg>
		{/snippet}
		Icon content
	</AccordionItem>
</Accordion>
