<!--
@component
Docs: Shelf. A playground over the number of cards, the heading and the buttons' names; then a row
that runs to its container's edges, and one whose cards all fit, without the buttons.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { GameCard } from '#lib/components/game-card/index.js';
	import { Shelf } from '#lib/components/shelf/index.js';
	import { art } from '../examples';
	import Playground from '../playground/Playground.svelte';
	import { boolean, number, text } from '../playground/controls';

	const names = ['Skyline Parkour', 'Frost Peak', 'Neon Drift', 'Quiet Woods'];
	const pictures = [art.skyline, art.frost, art.neon, art.woods];
	const games = Array.from({ length: 12 }, (_, index) => ({
		id: index + 1,
		name: `${names[index % names.length]} ${index + 1}`,
		thumbnail: pictures[index % pictures.length]
	}));
	const labels = { previous: 'Previous games', next: 'Next games' };
</script>

{#snippet cards(count: number)}
	{#each games.slice(0, count) as game (game.id)}
		<li class="w-56"><GameCard name={game.name} thumbnail={game.thumbnail} href="#top" /></li>
	{/each}
{/snippet}
{#snippet popular()}<h2 class="text-lg font-semibold">Popular</h2>{/snippet}

<div class="grid gap-4">
	<Playground
		description="The previous and next names show in the buttons' tooltips."
		controls={{
			cards: number(12, { min: 0, max: 12 }),
			heading: boolean(true),
			previous: text('Previous games'),
			next: text('Next games')
		}}
	>
		{#snippet example(values)}
			<Shelf
				class="w-full"
				heading={values.heading ? popular : undefined}
				labels={{ previous: values.previous, next: values.next }}
			>
				{@render cards(values.cards)}
			</Shelf>
		{/snippet}
	</Playground>
	<Card
		title="To the edges"
		description="With --shelf-bleed as wide as the padding, the cards scroll to the edges."
	>
		<div
			class="w-160 max-w-full overflow-hidden rounded-xl border border-border px-8 py-4"
			data-testid="edges"
		>
			<Shelf class="[--shelf-bleed:2rem]" heading={popular} {labels}>{@render cards(8)}</Shelf>
		</div>
	</Card>
	<Card title="All in view">
		<div class="w-160 max-w-full" data-testid="fitting">
			<Shelf heading={popular} {labels}>{@render cards(2)}</Shelf>
		</div>
	</Card>
</div>
