<!--
@component
Docs: InspectorPanel. A playground over every prop: the cards open and close, reorder by drag or
with Shift+arrows on a header while reordering is on, and each removable card has a menu that removes
it (the Transform card is marked unremovable, and keeps the button's place, so its subtitle lines up
with the others'). A checkbox at the end of a header turns its component on or off, which dims its body: the
Rigidbody's holds controls as well as values. The Audio Listener has nothing under its header, which
has no arrow. Each card's drag
handle names itself in a tooltip. Reset brings back the removed cards. Then a narrow panel whose long
titles and subtitles are cut with an ellipsis, and shown whole in a tooltip, with a button that gives
the first card another subtitle.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { Button } from '#lib/components/button/index.js';
	import { Checkbox } from '#lib/components/checkbox/index.js';
	import { Slider } from '#lib/components/slider/index.js';
	import { Toggle } from '#lib/components/toggle/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { ScrollArea } from '#lib/components/scroll-area/index.js';
	import { InspectorPanel, type InspectorCard } from '#lib/editor/inspector-panel/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean } from '../playground/controls';

	const allCards: InspectorCard[] = [
		{ id: 'transform', title: 'Transform', subtitle: '(3, 0, 0)', removable: false },
		{ id: 'mesh-renderer', title: 'Mesh Renderer', subtitle: 'Standard' },
		{ id: 'box-collider', title: 'Box Collider' },
		{ id: 'rigidbody', title: 'Rigidbody', subtitle: '1 kg' },
		{ id: 'audio-listener', title: 'Audio Listener', hasBody: false }
	];

	const fields: Record<string, [string, string][]> = {
		transform: [
			['Position', 'X 3  Y 0  Z 0'],
			['Rotation', 'X 0  Y 45  Z 0'],
			['Scale', 'X 1  Y 1  Z 1']
		],
		'mesh-renderer': [
			['Material', 'Standard'],
			['Cast Shadows', 'On'],
			['Receive Shadows', 'On']
		],
		'box-collider': [
			['Is Trigger', 'false'],
			['Center', 'X 0  Y 0  Z 0'],
			['Size', 'X 1  Y 1  Z 1']
		],
		rigidbody: [
			['Mass', '1'],
			['Drag', '0'],
			['Angular Drag', '0.05']
		]
	};

	let longCards = $state<InspectorCard[]>([
		{
			id: 'character-controller',
			title: 'Third Person Character Controller',
			subtitle: 'Capsule, radius 0.5 m, height 2 m, step offset 0.3 m'
		},
		{ id: 'audio-source', title: 'Audio Source', subtitle: 'footsteps_on_wet_gravel_loop_03.ogg' },
		{ id: 'box-collider', title: 'Box Collider' }
	]);

	/** Gives the character controller another height, in a new card, as an app that reads its cards again. */
	function resizeCharacter() {
		longCards = longCards.map((card) =>
			card.id === 'character-controller'
				? { ...card, subtitle: 'Capsule, radius 0.5 m, height 1.8 m, step offset 0.3 m' }
				: { ...card }
		);
	}

	let cards = $state(allCards);
	let expandedIds = $state(['transform', 'rigidbody']);

	function turn(card: InspectorCard, isOn: boolean) {
		cards = cards.map((other) => (other.id === card.id ? { ...other, dimmed: !isOn } : other));
	}

	const reorder: ComponentProps<typeof InspectorPanel>['reorder'] = {
		handleLabel: 'Drag to reorder',
		moveUpLabel: 'Move up',
		moveDownLabel: 'Move down',
		movedLabel: (card, position, count) => `${card.title} moved, ${position} of ${count}`
	};

	function remove(card: InspectorCard) {
		cards = cards.filter((c) => c.id !== card.id);
	}
</script>

{#snippet body(card: InspectorCard)}
	<div class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
		{#each fields[card.id] ?? [] as [label, value] (label)}
			<span class="py-0.5 text-muted">{label}</span>
			<span class="rounded bg-hover/40 px-2 py-0.5 font-mono">{value}</span>
		{/each}
	</div>
	{#if card.id === 'rigidbody'}
		<div class="mt-3 grid gap-3">
			<Slider label="Bounce" defaultValue={[40]} />
			<div class="flex flex-wrap items-center gap-3">
				<Checkbox size="sm" label="Use Gravity" defaultChecked />
				<Toggle size="sm" defaultPressed>Is Kinematic</Toggle>
				<Button size="sm" variant="primary">Apply a force</Button>
			</div>
		</div>
	{/if}
{/snippet}

{#snippet headerEnd(card: InspectorCard)}
	{#if card.id !== 'transform'}
		<Checkbox
			size="sm"
			aria-label={`${card.title} on`}
			checked={!card.dimmed}
			onCheckedChange={(details) => turn(card, details.checked === true)}
		/>
	{/if}
{/snippet}

<div class="grid gap-4">
	<Playground controls={{ reordering: boolean(true) }}>
		{#snippet example(values)}
			<div class="grid w-full gap-2">
				<div class="h-72 overflow-hidden rounded-xl border border-border">
					<ScrollArea class="size-full" label="Components">
						<InspectorPanel
							bind:cards
							bind:expandedIds
							content={body}
							{headerEnd}
							reorder={values.reordering ? reorder : undefined}
							menuLabel={(card) => `Actions of ${card.title}`}
							onRemove={remove}
							removeLabel={(card) => `Remove ${card.title}`}
						/>
					</ScrollArea>
				</div>
				<Button size="sm" class="justify-self-start" onclick={() => (cards = allCards)}>
					Reset the cards
				</Button>
			</div>
		{/snippet}
	</Playground>
	<Card
		title="Long titles and subtitles"
		description="The subtitle takes at most half the header and the title what remains, each cut with an ellipsis: the menu and the handle stay in the row, and a tooltip on the header shows both whole."
	>
		<div class="w-72 overflow-hidden rounded-xl border border-border">
			<ScrollArea class="size-full" label="Components with long names">
				<InspectorPanel
					bind:cards={longCards}
					menuLabel={(card) => `Actions of ${card.title}`}
					removeLabel={(card) => `Remove ${card.title}`}
					onRemove={(card) => (longCards = longCards.filter((c) => c.id !== card.id))}
					{reorder}
				/>
			</ScrollArea>
		</div>
		<Button size="sm" class="mt-2" onclick={resizeCharacter}>Make the character smaller</Button>
	</Card>
</div>
