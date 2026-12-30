<!--
@component
For the tests of `InspectorPanel`: two cards, each with a checkbox at its header's end and an item of
the app's in its menu, the second one removable.
-->
<script lang="ts">
	import { Checkbox } from '../../components/checkbox/index.js';
	import { MenuItem } from '../../components/menu/index.js';
	import InspectorPanel from './InspectorPanel.svelte';

	let {
		chosen
	}: {
		/** Told each control used, `on`, `open` or `remove`, and its card's id. */
		chosen: (control: string, id: string) => void;
	} = $props();
</script>

<InspectorPanel
	cards={[
		{ id: 'transform', title: 'Transform', removable: false },
		{ id: 'mesh', title: 'Mesh' }
	]}
	menuLabel={(card) => `Actions of ${card.title}`}
	onRemove={(card) => chosen('remove', card.id)}
	removeLabel={(card) => `Remove ${card.title}`}
>
	{#snippet headerEnd(card)}
		<Checkbox
			size="sm"
			aria-label={`${card.title} on`}
			checked
			onCheckedChange={() => chosen('on', card.id)}
		/>
	{/snippet}
	{#snippet menu(card)}
		<MenuItem value="open" onSelect={() => chosen('open', card.id)}>Open {card.title}</MenuItem>
	{/snippet}
</InspectorPanel>
