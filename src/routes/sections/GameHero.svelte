<!--
@component
Docs: GameHero. A playground over every prop: a game page's hero with its name, creator, tags,
description, Play, a Back button and other games at its side; then the hero over the picture that is
worst for the theme (white in the dark one, black in the light one), its name a link on two lines,
then with no byline; and at a phone's width, its long name on two lines.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { GameCard } from '#lib/components/game-card/index.js';
	import { GameHero } from '#lib/components/game-hero/index.js';
	import { Button } from '#lib/components/button/index.js';
	import { IconToggle } from '#lib/components/icon-toggle/index.js';
	import MingcuteArrowLeftLine from '~icons/mingcute/arrow-left-line';
	import MingcuteHeartLine from '~icons/mingcute/heart-line';
	import MingcutePlayFill from '~icons/mingcute/play-fill';
	import { theme } from '#lib/theme.svelte.js';
	import { art } from '../examples';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';

	// The prerendered page has the dark theme's picture, whose address hydration would leave as it is.
	let isHydrated = $state(false);
	onMount(() => {
		isHydrated = true;
	});

	/** A picture of one colour. */
	const plain = (fill: string) =>
		`data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><rect width='16' height='9' fill='${fill}'/></svg>`;
</script>

{#snippet back()}
	<Button variant="floating"><MingcuteArrowLeftLine aria-hidden="true" />Back</Button>
{/snippet}
{#snippet creator()}<b class="font-semibold text-fg">Lena Novak</b>{/snippet}
{#snippet kinds()}Parkour · Platformer{/snippet}
{#snippet play()}
	<p class="mb-5 max-w-130 text-md text-fg-2">
		Run across the roofs of a city at dusk, alone or with up to eleven friends.
	</p>
	<div class="flex items-center gap-3">
		<Button variant="primary" size="lg" pill><MingcutePlayFill aria-hidden="true" />Play</Button>
		<IconToggle label="Favourite" variant="floating" size="lg" class="rounded-full">
			<MingcuteHeartLine aria-hidden="true" />
		</IconToggle>
	</div>
{/snippet}
{#snippet others()}
	<h2 class="mb-3 text-md font-semibold">More by Lena Novak</h2>
	<GameCard class="w-44" name="Quiet Woods" thumbnail={art.woods} href="#top" />
{/snippet}

<div class="grid gap-8">
	<Playground
		controls={{
			name: text('Skyline Parkour'),
			thumbnail: choice(['skyline', 'frost', 'neon', 'woods', 'none']),
			href: choice(['none', '#top']),
			top: boolean(true),
			byline: boolean(true),
			tags: boolean(true),
			content: boolean(true),
			aside: boolean()
		}}
	>
		{#snippet example(values)}
			<div class="w-full overflow-hidden rounded-xl border border-border">
				<GameHero
					name={values.name}
					href={values.href === 'none' ? undefined : values.href}
					thumbnail={values.thumbnail === 'none' ? undefined : art[values.thumbnail]}
					top={values.top ? back : undefined}
					byline={values.byline ? creator : undefined}
					tags={values.tags ? kinds : undefined}
					aside={values.aside ? others : undefined}
					children={values.content ? play : undefined}
				/>
			</div>
		{/snippet}
	</Playground>
	<div>
		<h2 class="mb-1 text-md font-bold">Any picture</h2>
		<p class="mb-3 text-sm text-muted">
			The worst one for the theme: white in the dark one, black in the light one.
		</p>
		<div class="overflow-hidden rounded-xl border border-border" data-testid="worst-picture">
			<GameHero
				name="The extraordinarily long adventure of the lighthouse keeper"
				headingLevel={2}
				href="#top"
				thumbnail={isHydrated ? plain(theme.resolved === 'dark' ? 'white' : 'black') : undefined}
				byline={creator}
				tags={kinds}
				aside={others}
				children={play}
			/>
		</div>
		<div
			class="mt-4 overflow-hidden rounded-xl border border-border"
			data-testid="worst-picture-no-byline"
		>
			<GameHero
				name="Skyline Parkour"
				headingLevel={2}
				thumbnail={isHydrated ? plain(theme.resolved === 'dark' ? 'white' : 'black') : undefined}
				children={play}
			/>
		</div>
	</div>
	<div>
		<h2 class="mb-1 text-md font-bold">At a phone's width</h2>
		<p class="mb-3 text-sm text-muted">
			390 px wide: a smaller name, on up to two lines, and the aside under the rest.
		</p>
		<div
			class="w-[390px] max-w-full overflow-hidden rounded-xl border border-border"
			data-testid="phone-width"
		>
			<GameHero
				name="The extraordinarily long adventure of the lighthouse keeper"
				thumbnail={art.woods}
				byline={creator}
				aside={others}
			/>
		</div>
	</div>
</div>
