<!--
@component
Docs: TopNavigation. A playground over its items and the current one, then the bar over a picture,
and in a narrow container, where it scrolls to the current page's item.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { TopNavigation } from '#lib/components/top-navigation/index.js';
	import Playground from '../playground/Playground.svelte';
	import { choice, number, text } from '../playground/controls';
	import { art } from '../examples';

	const labels = ['Home', 'Discover', 'Library', 'Store', 'My creations'] as const;

	/** The first `count` items, the one labelled `active` marked as the current page. */
	const items = (active: string, count: number = labels.length) =>
		labels.slice(0, count).map((label) => ({ label, href: '#top', active: label === active }));
</script>

<div class="grid gap-4">
	<Playground
		description="active marks the item of the current page."
		controls={{
			label: text('Main'),
			count: number(5, { min: 2, max: labels.length }),
			active: choice(labels)
		}}
	>
		{#snippet example(values)}
			<TopNavigation label={values.label} items={items(values.active, values.count)} />
		{/snippet}
	</Playground>
	<Card title="Over a picture">
		<div
			class="flex h-40 items-start justify-center rounded-lg bg-cover bg-center p-4"
			style:background-image="url({art.skyline})"
		>
			<TopNavigation label="Over a picture" items={items('Home')} />
		</div>
	</Card>
	<Card title="Short of room" description="The items scroll sideways, the current page's in view.">
		<div class="w-72" data-testid="narrow">
			<TopNavigation label="Short of room" items={items('My creations')} />
		</div>
	</Card>
</div>
