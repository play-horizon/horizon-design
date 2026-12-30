<!--
@component
Docs: GameCard. A playground over its link, button or plain display, its picture and every slot, then
cards with when they were played, one of them current, a row with player counts, cards with editing
avatars, a status, a Play button and no thumbnail (a game icon), a plain card that leads nowhere,
cards whose long name truncates, cards over a white and a black picture, and cards with links and
controls of their own over them.
-->
<script lang="ts">
	import { GameCard } from '#lib/components/game-card/index.js';
	import { PlayerCount } from '#lib/components/player-count/index.js';
	import { AvatarStack } from '#lib/components/avatar-stack/index.js';
	import { Button } from '#lib/components/button/index.js';
	import MingcutePlayFill from '~icons/mingcute/play-fill';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';
	import { art, people } from '../examples';

	let opened = $state('');
	const longName =
		'The extraordinarily long adventure of the lighthouse keeper, the storm and the island that moved';
	const games = [
		{
			id: 'skyline',
			name: 'Skyline Parkour',
			art: art.skyline,
			count: '988',
			tags: 'parkour · platformer'
		},
		{
			id: 'frost',
			name: 'Frostbite Arena',
			art: art.frost,
			count: '412',
			tags: 'fighting · action'
		},
		{ id: 'neon', name: 'Neon Drift', art: art.neon, count: '1,204', tags: 'racing' },
		{ id: 'woods', name: 'Quiet Woods', art: art.woods, count: '377', tags: 'survival · horror' }
	];
</script>

<div class="grid gap-8">
	<Playground
		controls={{
			name: text('Neon Drift'),
			target: choice(['button', 'link', 'none'] as const),
			thumbnail: boolean(true),
			icon: boolean(),
			overlay: boolean(),
			corner: boolean(),
			meta: boolean(true),
			end: choice(['none', 'count', 'button'] as const),
			current: boolean()
		}}
	>
		{#snippet example(values)}
			{#snippet overlay()}
				<PlayerCount variant="overlay" count="1,204" label="playing now" />
			{/snippet}
			{#snippet corner()}
				<AvatarStack
					people={people.slice(0, 2)}
					label="Friends playing"
					overflowText={(n) => `+${n}`}
				/>
			{/snippet}
			{#snippet meta()}racing · multiplayer{/snippet}
			{#snippet end()}
				{#if values.end === 'button'}
					<Button variant="primary" size="sm" aria-label="Play {values.name}">
						<MingcutePlayFill aria-hidden="true" />Play
					</Button>
				{:else}
					1,204
				{/if}
			{/snippet}
			<GameCard
				class="w-72"
				name={values.name}
				current={values.current}
				href={values.target === 'link' ? '#top' : undefined}
				onclick={values.target === 'button' ? () => (opened = values.name) : undefined}
				thumbnail={values.thumbnail ? art.neon : undefined}
				icon={values.icon ? art.icon : undefined}
				overlay={values.overlay ? overlay : undefined}
				corner={values.corner ? corner : undefined}
				meta={values.meta ? meta : undefined}
				end={values.end === 'none' ? undefined : end}
			/>
		{/snippet}
	</Playground>
	<div>
		<h2 class="mb-3 text-lg font-bold">Continue playing</h2>
		<div class="grid grid-cols-3 gap-4" data-testid="continue">
			{#each games.slice(0, 3) as game, index (game.id)}
				<GameCard
					name={game.name}
					thumbnail={game.art}
					current={index === 0}
					onclick={() => (opened = game.name)}
				>
					{#snippet meta()}2 hours ago{/snippet}
				</GameCard>
			{/each}
		</div>
	</div>
	<div>
		<h2 class="mb-3 text-lg font-bold">Popular</h2>
		<div class="grid grid-cols-2 gap-4">
			{#each games as game (game.id)}
				<GameCard name={game.name} thumbnail={game.art} onclick={() => (opened = game.name)}>
					{#snippet end()}
						{game.count}<span class="sr-only">playing now</span>
					{/snippet}
				</GameCard>
			{/each}
		</div>
	</div>
	<div>
		<h2 class="mb-3 text-lg font-bold">My games</h2>
		<div class="grid grid-cols-2 gap-4">
			<GameCard
				name="Harbor Tycoon"
				thumbnail={art.frost}
				icon={art.icon}
				onclick={() => (opened = 'Harbor Tycoon')}
			>
				{#snippet corner()}
					<AvatarStack
						people={people.slice(0, 2)}
						label="Editing now"
						overflowText={(n) => `+${n}`}
					/>
				{/snippet}
				{#snippet meta()}46 playing{/snippet}
				{#snippet end()}
					<Button variant="primary" size="sm" aria-label="Play Harbor Tycoon">
						<MingcutePlayFill aria-hidden="true" />Play
					</Button>
				{/snippet}
			</GameCard>
			<GameCard name="Rooftop trials" onclick={() => (opened = 'Rooftop trials')}>
				{#snippet meta()}Not published{/snippet}
			</GameCard>
		</div>
	</div>
	<div>
		<h2 class="mb-3 text-lg font-bold">Any picture</h2>
		<div class="grid grid-cols-2 gap-4" data-testid="any-picture">
			{#each [{ name: 'Snowfield', fill: 'white' }, { name: 'Midnight', fill: 'black' }] as { name, fill } (fill)}
				<GameCard
					{name}
					thumbnail="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><rect width='16' height='9' fill='{fill}'/></svg>"
				>
					{#snippet meta()}Yesterday{/snippet}
				</GameCard>
			{/each}
		</div>
	</div>
	<div>
		<h2 class="mb-3 text-lg font-bold">Display only</h2>
		<p class="mb-3 text-sm text-muted">Without href or onclick: no hover, nothing to focus.</p>
		<div class="grid grid-cols-3 gap-4">
			<GameCard name="Quiet Woods" thumbnail={art.woods}>
				{#snippet meta()}Developer{/snippet}
			</GameCard>
		</div>
	</div>
	<div>
		<h2 class="mb-3 text-lg font-bold">Long names</h2>
		<p class="mb-3 text-sm text-muted">
			A name longer than the card truncates; the card keeps its width.
		</p>
		<div class="grid grid-cols-3 items-start gap-4" data-testid="long-names">
			<GameCard name={longName} thumbnail={art.skyline} onclick={() => (opened = longName)}>
				{#snippet meta()}adventure{/snippet}
			</GameCard>
			<GameCard
				class="col-span-2"
				name={longName}
				thumbnail={art.skyline}
				icon={art.icon}
				onclick={() => (opened = longName)}
			>
				{#snippet meta()}Last played yesterday{/snippet}
				{#snippet end()}
					<Button variant="primary" size="sm" aria-label="Play {longName}">
						<MingcutePlayFill aria-hidden="true" />Play
					</Button>
				{/snippet}
			</GameCard>
		</div>
	</div>
	<div>
		<h2 class="mb-3 text-lg font-bold">Controls on a card</h2>
		<p class="mb-3 text-sm text-muted">
			The links and buttons drawn on a card are their own; everything else opens the card.
		</p>
		<div class="grid grid-cols-3 gap-4" data-testid="controls">
			<GameCard name="Frostbite Arena" thumbnail={art.frost} onclick={() => (opened = 'the arena')}>
				{#snippet overlay()}
					<PlayerCount variant="overlay" count="412" label="playing now" />
				{/snippet}
				{#snippet corner()}
					<div class="flex items-center gap-1.5">
						<AvatarStack
							people={people.slice(0, 1)}
							label="Friends playing"
							overflowText={(n) => `+${n}`}
						/>
						<Button size="xs" onclick={() => (opened = 'the invitation')}>Invite</Button>
						<Button size="xs" disabled>Report</Button>
					</div>
				{/snippet}
				{#snippet meta()}
					<span class="truncate">fighting · action · ranked seasons · local multiplayer</span>
					<a href="#top" class="shrink-0 underline">Studio</a>
				{/snippet}
			</GameCard>
			<GameCard
				class="col-span-2"
				name="Neon Drift"
				thumbnail={art.neon}
				onclick={() => (opened = 'the race')}
			>
				{#snippet meta()}racing · <a href="#top" class="underline">Studio</a>{/snippet}
			</GameCard>
		</div>
	</div>
	<p class="text-sm text-muted" aria-live="polite" data-testid="opened">
		{opened ? `Opened ${opened}` : 'Choose a card.'}
	</p>
</div>
