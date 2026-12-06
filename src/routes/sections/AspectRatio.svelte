<!--
@component
Docs: AspectRatio. A playground over the ratio and the frame's width, then the common ratios side
by side, each holding the same image, and a frame clipping text taller than it.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { AspectRatio } from '#lib/components/aspect-ratio/index.js';
	import Playground from '../playground/Playground.svelte';
	import { choice, number } from '../playground/controls';
	import { art } from '../examples';

	const ratios = {
		'16 / 9': 16 / 9,
		'4 / 3': 4 / 3,
		'1 / 1': 1,
		'21 / 9': 21 / 9,
		'3 / 4': 3 / 4,
		'9 / 16': 9 / 16
	};
	const ratioNames = Object.keys(ratios) as (keyof typeof ratios)[];
</script>

<div class="grid gap-4">
	<Playground
		description="width is only the example frame's, in pixels."
		controls={{
			ratio: choice(ratioNames),
			width: number(320, { min: 80, max: 480, step: 20 })
		}}
	>
		{#snippet example(values)}
			<div class="max-w-full" style:width="{values.width}px">
				<AspectRatio ratio={ratios[values.ratio]} class="rounded-lg">
					<img
						src={art.skyline}
						alt="A city skyline at sunset"
						class="h-full w-full object-cover"
					/>
				</AspectRatio>
			</div>
		{/snippet}
	</Playground>
	<Card title="Ratios" description="The image is cropped to fill each frame.">
		<div class="grid grid-cols-2 items-start gap-4 sm:grid-cols-3">
			{#each ratioNames as name (name)}
				<figure class="grid gap-1.5">
					<AspectRatio ratio={ratios[name]} class="rounded-lg">
						<img src={art.frost} alt="" class="h-full w-full object-cover" />
					</AspectRatio>
					<figcaption class="text-xs text-muted">{name}</figcaption>
				</figure>
			{/each}
		</div>
	</Card>
	<Card title="Taller content" description="Content taller than the frame is clipped to it.">
		<div class="w-60">
			<AspectRatio ratio={16 / 9} class="rounded-lg border border-border bg-sunken">
				<p class="p-3 text-sm text-muted">
					A frame keeps its ratio whatever it holds. This text runs longer than the frame is high,
					so its last lines are clipped at the frame's lower edge instead of spilling over what
					follows it on the page. Without the clipping, it would run under the next card.
				</p>
			</AspectRatio>
		</div>
	</Card>
</div>
