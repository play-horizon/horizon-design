<!--
@component
Docs: ThumbnailGrid. A thousand assets in a panel: pictures, icons of the kinds that have none, one
on its way with its progress, and one with a mark. The playground sets the layout, the least width
of a tile, whether several can be chosen and whether each has its kind as a caption; the item chosen and the one opened are written under the grid. The same assets show as a
list, each with its kind. In a third grid several can be chosen, each with its kind as a caption. A
button opens another grid at an item far down, with `reveal`, and one
beside it turns that grid into a list and back.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { Avatar } from '#lib/components/avatar/index.js';
	import { Button } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { Progress } from '#lib/components/progress/index.js';
	import { ThumbnailGrid } from '#lib/editor/thumbnail-grid/index.js';
	import MingcuteBox3Line from '~icons/mingcute/box-3-line';
	import MingcuteMusic2Line from '~icons/mingcute/music-2-line';
	import { art } from '../examples';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, number } from '../playground/controls';

	interface Asset {
		id: string;
		name: string;
		kind: 'picture' | 'model' | 'sound';
		picture?: string;
		progress?: number;
		openBy?: string;
	}

	const kindNames = { picture: 'Picture', model: 'Model', sound: 'Sound' };
	const pictures = [art.skyline, art.frost, art.woods];
	const names = [
		'Sunset sky',
		'Ice floor',
		'Pine forest',
		'Footsteps on wet gravel',
		'Lantern post'
	];

	const assets: Asset[] = [
		{ id: 'tower', name: 'Watchtower', kind: 'model', progress: 42 },
		...Array.from({ length: 1000 }, (_, index): Asset => {
			const kind = index % 5 === 3 ? 'sound' : index % 5 === 4 ? 'model' : 'picture';
			return {
				id: `asset-${index}`,
				name: index < 5 ? names[index] : `${names[index % 5]} ${Math.floor(index / 5) + 1}`,
				kind,
				picture: kind === 'picture' ? pictures[index % 3] : undefined,
				openBy: index === 1 ? 'Ada Lovelace' : undefined
			};
		})
	];

	let selected = $state<string | null>('asset-0');
	let selection = $state<readonly string[]>([]);
	let opened = $state('Nothing opened yet');
	let isOpen = $state(false);
	let openedLayout = $state<'grid' | 'list'>('grid');
	let openedGrid = $state<{ reveal: (key: string) => void }>();

	async function openAtItem() {
		isOpen = true;
		await tick();
		openedGrid?.reveal('asset-500');
	}

	async function changeLayout() {
		openedLayout = openedLayout === 'grid' ? 'list' : 'grid';
		await tick();
		openedGrid?.reveal('asset-500');
	}
</script>

{#snippet picture(asset: Asset, iconClass: string)}
	{#if asset.picture}
		<img src={asset.picture} alt="" class="size-full object-cover" draggable="false" />
	{:else if asset.kind === 'sound'}
		<MingcuteMusic2Line class={iconClass} aria-hidden="true" />
	{:else}
		<MingcuteBox3Line class={iconClass} aria-hidden="true" />
	{/if}
{/snippet}

{#snippet smallThumbnail(asset: Asset)}
	{@render picture(asset, 'size-4')}
{/snippet}

{#snippet marks(asset: Asset)}
	{#if asset.openBy}
		<Avatar size="xs" alt="Open by {asset.openBy}" fallback="AL" tone={2} />
	{/if}
{/snippet}

{#snippet details(asset: Asset)}
	{asset.progress === undefined ? kindNames[asset.kind] : `${asset.progress}%`}
{/snippet}

{#snippet caption(asset: Asset)}
	{kindNames[asset.kind]}
{/snippet}

{#snippet thumbnail(asset: Asset)}
	{@render picture(asset, 'size-7')}
	{#if asset.progress !== undefined}
		<div class="absolute inset-x-2 bottom-2">
			<Progress label="Importing {asset.name}" hideLabel value={asset.progress} />
		</div>
	{/if}
{/snippet}

<div class="grid gap-4">
	<Playground
		controls={{
			layout: choice(['grid', 'list']),
			minTileSize: number(84, { min: 48, max: 200 }),
			multiple: boolean(),
			caption: boolean()
		}}
	>
		{#snippet example(values)}
			<div class="grid w-full gap-2">
				<ThumbnailGrid
					class="h-80 w-full"
					items={assets}
					keyOf={(asset) => asset.id}
					nameOf={(asset) => asset.name}
					label="Assets"
					layout={values.layout}
					minTileSize={values.minTileSize}
					multiple={values.multiple}
					caption={values.caption ? caption : undefined}
					bind:selected
					onOpen={(asset) => (opened = `Opened ${asset.name}`)}
					thumbnail={values.layout === 'list' ? smallThumbnail : thumbnail}
					{marks}
					{details}
				/>
				<p class="font-mono text-xs text-muted select-text" data-testid="opened">
					{selected ?? 'Nothing'} · {opened}
				</p>
			</div>
		{/snippet}
	</Playground>
	<Card title="A list">
		<ThumbnailGrid
			class="h-60 w-full"
			items={assets}
			keyOf={(asset) => asset.id}
			nameOf={(asset) => asset.name}
			label="Assets in a list"
			layout="list"
			selected="asset-1"
			thumbnail={smallThumbnail}
			{marks}
			{details}
		/>
	</Card>
	<Card title="Several to choose">
		<div class="grid w-full gap-2">
			<ThumbnailGrid
				class="h-60 w-full"
				items={assets}
				keyOf={(asset) => asset.id}
				nameOf={(asset) => asset.name}
				label="Assets to pick"
				multiple
				bind:selection
				{thumbnail}
				{caption}
			/>
			<p class="font-mono text-xs text-muted">{selection.length} chosen</p>
		</div>
	</Card>
	<Card title="Opened at an item">
		<div class="grid w-full justify-items-start gap-2">
			<div class="flex gap-2">
				<Button size="sm" onclick={openAtItem}>Open at asset 500</Button>
				{#if isOpen}
					<Button size="sm" onclick={changeLayout}>
						{openedLayout === 'grid' ? 'Show as a list' : 'Show as a grid'}
					</Button>
				{/if}
			</div>
			{#if isOpen}
				<ThumbnailGrid
					bind:this={openedGrid}
					class="h-60 w-full"
					items={assets}
					keyOf={(asset) => asset.id}
					nameOf={(asset) => asset.name}
					label="Assets opened at one"
					layout={openedLayout}
					thumbnail={openedLayout === 'list' ? smallThumbnail : thumbnail}
					selected="asset-500"
				/>
			{/if}
		</div>
	</Card>
</div>
