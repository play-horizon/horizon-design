<!--
@component
Docs: VoteButtons. A playground over every prop (the account's vote, the counts, the labels,
the look, disabled), then a vote that can be taken back, each vote shown pressed, the floating look
over a picture, the disabled state for an account that may not vote yet, and the buttons in a flex
column, at their width and stretched.
-->
<script lang="ts">
	import { VoteButtons, type Vote } from '#lib/components/vote-buttons/index.js';
	import { Button } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import MingcutePlayFill from '~icons/mingcute/play-fill';
	import { art } from '../examples';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';

	let vote = $state<Vote>('up');
	const labels = { group: 'Vote', up: 'Vote up', down: 'Vote down' };
</script>

<div class="grid gap-4">
	<Playground
		description="The up and down labels show in each button's tooltip and start its name, before its count; the group's is only announced."
		controls={{
			vote: choice(['none', 'up', 'down'] as const),
			upCount: text('4.2k'),
			downCount: text('310'),
			group: text('Vote'),
			up: text('Vote up'),
			down: text('Vote down'),
			variant: choice(['default', 'floating'] as const),
			disabled: boolean()
		}}
	>
		{#snippet example(values)}
			<VoteButtons
				vote={values.vote === 'none' ? null : values.vote}
				upCount={values.upCount}
				downCount={values.downCount}
				labels={{ group: values.group, up: values.up, down: values.down }}
				variant={values.variant}
				disabled={values.disabled}
			/>
		{/snippet}
	</Playground>
	<Card title="Voting" description="Pressing the current vote again takes it back.">
		<div class="flex items-center gap-4">
			<VoteButtons
				bind:vote
				upCount={vote === 'up' ? '4.2k' : '4.1k'}
				downCount={vote === 'down' ? '311' : '310'}
				{labels}
			/>
			<span class="text-sm text-muted">Your vote: {vote ?? 'none'}</span>
		</div>
	</Card>
	<Card title="Votes" description="No vote, an up vote and a down vote.">
		<div class="flex flex-wrap items-center gap-4">
			<VoteButtons vote={null} upCount="4.2k" downCount="310" {labels} />
			<VoteButtons vote="up" upCount="4.2k" downCount="310" {labels} />
			<VoteButtons vote="down" upCount="4.2k" downCount="310" {labels} />
		</div>
	</Card>
	<Card title="Over a picture" description="Beside a page's xl actions.">
		<div
			class="flex flex-wrap items-center gap-3 rounded-lg bg-cover bg-center p-6"
			style:background-image="url({art.skyline})"
			data-testid="floating"
		>
			<Button variant="primary" size="xl" pill><MingcutePlayFill aria-hidden="true" />Play</Button>
			<VoteButtons variant="floating" upCount="4.2k" downCount="310" {labels} />
			<VoteButtons variant="floating" vote="up" upCount="4.2k" downCount="310" {labels} />
		</div>
	</Card>
	<Card title="Not allowed yet">
		<div class="flex items-center gap-4">
			<VoteButtons upCount="4.2k" downCount="310" {labels} disabled />
			<span class="text-sm text-muted">Play the game to vote on it.</span>
		</div>
	</Card>
	<Card title="In a column" description="As wide as its content; the class w-full stretches it.">
		<div class="flex w-80 max-w-full flex-col gap-6" data-testid="column">
			<VoteButtons upCount="4.2k" downCount="310" {labels} />
			<VoteButtons class="w-full" upCount="4.2k" downCount="310" {labels} />
		</div>
	</Card>
</div>
