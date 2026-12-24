<!--
@component
Docs: Timeline. A document's history of 1,000 changes by three people, newest first, each at its
author's avatar, in a panel 20 rem high: choose a change (it would show as a preview, written
under the panel), restore it from the bar under the list, or show one person's changes only.
Then an empty history.
-->
<script lang="ts">
	import { Avatar } from '#lib/components/avatar/index.js';
	import { Button } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { NativeSelect } from '#lib/components/native-select/index.js';
	import { Timeline, type TimelineEntry } from '#lib/editor/timeline/index.js';
	import { people } from '../examples';

	const authors = people.slice(0, 3);
	const changes = [
		'Moved Coin',
		'Renamed Gate to Exit gate',
		'Changed Lamp intensity',
		'Added Spawner'
	];

	/** The history, newest first: change `index` is by the authors in turn, a minute apart. */
	const history = Array.from({ length: 1000 }, (_, index) => {
		const author = authors[index % authors.length];
		return {
			id: String(1000 - index),
			title: changes[index % changes.length],
			detail: `${author.name} · ${index + 1} min ago`,
			author
		};
	});

	let author = $state('');
	let selectedId = $state<string | null>(null);
	let status = $state('Showing the latest version');

	const shown = $derived(history.filter((entry) => author === '' || entry.author.id === author));

	function authorOf(entry: TimelineEntry) {
		return history.find((other) => other.id === entry.id)?.author;
	}
</script>

<div class="grid gap-4">
	<Card
		title="A document's history"
		description="Choose a change to preview it, restore it from the bar under the list, or show one person's changes."
	>
		<div class="grid max-w-md gap-2">
			<NativeSelect size="sm" bind:value={author} aria-label="Author" class="justify-self-start">
				<option value="">Everyone</option>
				{#each authors as person (person.id)}
					<option value={person.id}>{person.name}</option>
				{/each}
			</NativeSelect>
			<div class="h-80 overflow-hidden rounded-xl border border-border">
				<Timeline
					class="h-full"
					entries={shown}
					label="History"
					emptyText="No changes yet."
					bind:selectedId
					onSelect={(entry) => (status = `Previewing ${entry.title} (${entry.id})`)}
				>
					{#snippet marker(entry)}
						{@const person = authorOf(entry)}
						{#if person}
							<Avatar size="xs" fallback={person.initials} personId={person.id} />
						{/if}
					{/snippet}
					{#snippet actions(entry, titleId)}
						<Button
							size="xs"
							aria-describedby={titleId}
							onclick={() => (status = `Restored ${entry.title} (${entry.id})`)}
						>
							Restore
						</Button>
					{/snippet}
				</Timeline>
			</div>
			<p class="text-xs text-muted" data-slot="timeline-status">{status}</p>
		</div>
	</Card>
	<Card title="No history" description="A document nobody has changed yet.">
		<div class="h-32 overflow-hidden rounded-xl border border-border">
			<Timeline class="h-full" entries={[]} label="History" emptyText="No changes yet." />
		</div>
	</Card>
</div>
