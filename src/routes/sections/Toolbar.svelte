<!--
@component
Docs: Toolbar. A playground over its layout and its capsule, then the capsules of a view (its tools,
its options and a column) over a picture, and a bar on a panel, with no surface of its own, that
wraps in a narrow one.
-->
<script lang="ts">
	import { Button } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { IconButton } from '#lib/components/icon-button/index.js';
	import { IconToggle } from '#lib/components/icon-toggle/index.js';
	import { Toolbar, ToolbarSeparator } from '#lib/components/toolbar/index.js';
	import MingcuteAxis3dLine from '~icons/mingcute/axis-3d-line';
	import MingcuteFocusLine from '~icons/mingcute/focus-line';
	import MingcuteMagnetLine from '~icons/mingcute/magnet-line';
	import MingcuteMapLine from '~icons/mingcute/map-line';
	import MingcuteMoveLine from '~icons/mingcute/move-line';
	import MingcuteRefresh2Line from '~icons/mingcute/refresh-2-line';
	import MingcuteScaleLine from '~icons/mingcute/scale-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';
	import { art } from '../examples';

	let tool = $state('move');
	let local = $state(true);
	let map = $state(false);
	const tools = [
		{ id: 'move', label: 'Move', Icon: MingcuteMoveLine },
		{ id: 'rotate', label: 'Rotate', Icon: MingcuteRefresh2Line },
		{ id: 'scale', label: 'Scale', Icon: MingcuteScaleLine }
	];
</script>

{#snippet transformTools()}
	{#each tools as { id, label, Icon } (id)}
		<IconToggle
			{label}
			size="sm"
			variant="ghost"
			bind:pressed={() => tool === id, () => (tool = id)}
		>
			<Icon aria-hidden="true" />
		</IconToggle>
	{/each}
	<ToolbarSeparator />
	<IconToggle label="Local axes" size="sm" variant="ghost" bind:pressed={local}>
		<MingcuteAxis3dLine aria-hidden="true" />
	</IconToggle>
{/snippet}

<div class="grid gap-4">
	<Playground
		controls={{
			label: text('Transform tools'),
			orientation: choice(['horizontal', 'vertical'] as const),
			floating: boolean(true)
		}}
	>
		{#snippet example(values)}
			<Toolbar {...values}>{@render transformTools()}</Toolbar>
		{/snippet}
	</Playground>
	<Card
		title="Over a view"
		description="Each capsule is one Tab stop; the arrow keys, Home and End move between its tools."
	>
		<div class="relative h-60 overflow-hidden rounded-lg">
			<img src={art.skyline} alt="" class="absolute inset-0 size-full object-cover" />
			<Toolbar label="Tools" floating class="absolute top-2.5 left-2.5">
				{@render transformTools()}
				<Button size="sm" variant="ghost"><MingcuteMagnetLine aria-hidden="true" />0.5 m</Button>
			</Toolbar>
			<Toolbar
				label="View options"
				floating
				orientation="vertical"
				class="absolute top-2.5 right-2.5"
			>
				<IconToggle label="Map" size="sm" variant="ghost" bind:pressed={map} side="left">
					<MingcuteMapLine aria-hidden="true" />
				</IconToggle>
				<ToolbarSeparator />
				<IconButton label="Frame the selection" size="sm" side="left">
					<MingcuteFocusLine aria-hidden="true" />
				</IconButton>
			</Toolbar>
		</div>
	</Card>
	<Card
		title="On a panel"
		description="Without floating, the bar has no surface; it wraps when short of room."
	>
		<div class="w-24 rounded-md border border-border p-1.5">
			<Toolbar label="Panel tools">{@render transformTools()}</Toolbar>
		</div>
	</Card>
</div>
