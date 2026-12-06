<!--
@component
Docs: GameHero. A playground over every prop: a game page's banner with its icon, name, creator
and tags, and a Back button of the `art` variant, readable over the art when hovered; then the
same banner at a phone's width, its long name on two lines.
-->
<script lang="ts">
	import { GameHero } from '#lib/components/game-hero/index.js';
	import { Avatar } from '#lib/components/avatar/index.js';
	import { Button } from '#lib/components/button/index.js';
	import MingcuteArrowLeftLine from '~icons/mingcute/arrow-left-line';
	import { art } from '../examples';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';
</script>

{#snippet phoneByline()}
	<Avatar size="xs" personId="lena-novak" fallback="LN" />
	<span>by <b class="text-fg">lena_n</b></span>
{/snippet}

<div class="grid gap-8">
	<Playground
		controls={{
			name: text('Skyline Obby'),
			thumbnail: choice(['skyline', 'frost', 'neon', 'woods', 'none']),
			icon: boolean(true),
			back: boolean(true),
			byline: boolean(true),
			tags: boolean(true)
		}}
	>
		{#snippet example(values)}
			{#snippet top()}
				<Button size="sm" variant="art"><MingcuteArrowLeftLine aria-hidden="true" />Back</Button>
			{/snippet}
			{#snippet byline()}
				<Avatar size="xs" personId="lena-novak" fallback="LN" />
				<span>by <b class="text-fg">lena_n</b></span>
			{/snippet}
			{#snippet tags()}
				<span>obby · platformer · social</span>
			{/snippet}
			<div class="w-full overflow-hidden rounded-xl border border-border bg-background pb-6">
				<GameHero
					name={values.name}
					thumbnail={values.thumbnail === 'none' ? undefined : art[values.thumbnail]}
					icon={values.icon ? art.icon : undefined}
					top={values.back ? top : undefined}
					byline={values.byline ? byline : undefined}
					tags={values.tags ? tags : undefined}
				/>
			</div>
		{/snippet}
	</Playground>
	<div>
		<h3 class="mb-1 text-md font-bold">At a phone's width</h3>
		<p class="mb-3 text-sm text-muted">
			390 px wide: a smaller name, on up to two lines, and a smaller icon.
		</p>
		<div
			class="w-[390px] max-w-full overflow-hidden rounded-xl border border-border bg-background pb-6"
			data-testid="phone-width"
		>
			<GameHero
				name="The extraordinarily long adventure of the lighthouse keeper"
				thumbnail={art.woods}
				icon={art.icon}
				byline={phoneByline}
			/>
		</div>
	</div>
</div>
