<!--
@component
Test fixture of `ViewWindow`: a view, as an app wraps it, holding the fields of a component or, without
one, the cards, stars and pictures that listen to the keys and the pointer of the window they are in.
-->
<script lang="ts">
	import { Carousel } from '#lib/components/carousel/index.js';
	import { RatingGroup } from '#lib/components/rating-group/index.js';
	import { components, types } from '../../../routes/property-schema';
	import InspectorPanel from '../inspector-panel/InspectorPanel.svelte';
	import type { PropertyGridLabels } from '../property-grid/context';
	import type { PropertyPath } from '../property-grid/metadata';
	import PropertyGrid from '../property-grid/PropertyGrid.svelte';
	import ViewWindow from './ViewWindow.svelte';

	let {
		component,
		value = {},
		labels,
		onValueChange,
		onValueChangeEnd
	}: {
		/** The component whose fields are shown, of the docs page's schema; none for the cards. */
		component?: string;
		/** Its value, which nothing writes but the test. */
		value?: Record<string, unknown>;
		labels: PropertyGridLabels;
		onValueChange: (path: PropertyPath, value: unknown) => void;
		onValueChangeEnd: (path: PropertyPath, value: unknown) => void;
	} = $props();

	let cards = $state([
		{ id: 'transform', title: 'Transform' },
		{ id: 'mesh', title: 'Mesh' },
		{ id: 'collider', title: 'Collider' }
	]);
	const fields = $derived(components.find(({ name }) => name === component)?.fields ?? []);
</script>

{#snippet picture()}<p>Picture</p>{/snippet}

<ViewWindow>
	{#if component}
		<PropertyGrid {fields} {types} {value} {labels} {onValueChange} {onValueChangeEnd} />
	{:else}
		<InspectorPanel
			bind:cards
			reorder={{
				handleLabel: 'Drag to reorder',
				moveUpLabel: 'Move up',
				moveDownLabel: 'Move down',
				movedLabel: (card, position, count) => `${card.title} moved, ${position} of ${count}`
			}}
			menuLabel={(card) => `More for ${card.title}`}
			onRemove={(card) => (cards = cards.filter(({ id }) => id !== card.id))}
			removeLabel={(card) => `Remove ${card.title}`}
		/>
		<RatingGroup
			label="Score"
			translations={{ ratingValueText: (index) => `${index} stars`, roleDescription: 'rating' }}
		/>
		<Carousel
			label="Pictures"
			slides={[picture, picture]}
			translations={{
				prevTrigger: 'Back',
				nextTrigger: 'Forward',
				indicator: (index) => `Show ${index + 1}`,
				item: (index) => `Picture ${index + 1}`,
				roleDescription: 'slideshow',
				slideRoleDescription: 'picture'
			}}
		/>
	{/if}
</ViewWindow>
