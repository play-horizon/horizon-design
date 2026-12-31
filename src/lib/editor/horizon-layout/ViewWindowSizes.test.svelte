<!--
@component
Test fixture of `ViewWindow`: a view holding the components that follow their own size, or turn on
each frame, as an app wraps it.
-->
<script lang="ts">
	import { ActionBar } from '#lib/components/action-bar/index.js';
	import { SegmentGroup } from '#lib/components/segment-group/index.js';
	import { ThemeSwitch } from '#lib/components/theme-switch/index.js';
	import { VirtualList } from '#lib/components/virtual-list/index.js';
	import AssetPreview from '../asset-preview/AssetPreview.svelte';
	import ConsolePanel from '../console-panel/ConsolePanel.svelte';
	import InspectorPanel from '../inspector-panel/InspectorPanel.svelte';
	import ThumbnailGrid from '../thumbnail-grid/ThumbnailGrid.svelte';
	import ViewWindow from './ViewWindow.svelte';

	const view = { setAngle: () => {}, resize: () => {}, destroy: () => {} };
</script>

<ViewWindow>
	<ActionBar label="Actions"><button type="button">Archive</button></ActionBar>
	<SegmentGroup items={[{ value: 'move', label: 'Move' }]} value="move" />
	<ThemeSwitch labels={{ group: 'Theme', system: 'System', dark: 'Dark', light: 'Light' }} />
	<VirtualList items={['Rally']} itemHeight={20} key={(item) => item}>
		{#snippet row(item)}{item}{/snippet}
	</VirtualList>
	<AssetPreview
		source={{ kind: 'model', renderer: { mount: () => view } }}
		labels={{
			failed: 'Failed',
			play: 'Play',
			pause: 'Pause',
			position: 'Position',
			time: (seconds) => `${seconds} s`,
			rotation: 'Rotation',
			angle: (degrees) => `${degrees} degrees`
		}}
	/>
	<ConsolePanel
		lines={[{ id: 'a', level: 'log', message: 'Started' }]}
		labels={{
			list: 'Output',
			search: 'Filter',
			level: (level, count) => `${count} ${level}`,
			clear: 'Clear',
			openLocation: (location) => `Open ${location}`,
			empty: 'No output',
			noMatch: 'No match'
		}}
	/>
	<InspectorPanel
		cards={[{ id: 'mesh', title: 'Mesh' }]}
		menuLabel={(card) => `Actions of ${card.title}`}
		reorder={{
			handleLabel: 'Drag to reorder',
			moveUpLabel: 'Move up',
			moveDownLabel: 'Move down',
			movedLabel: (card, position, count) => `${card.title} moved, ${position} of ${count}`
		}}
	/>
	<ThumbnailGrid items={['Rock']} keyOf={(name) => name} nameOf={(name) => name} label="Assets">
		{#snippet thumbnail(name)}{name}{/snippet}
	</ThumbnailGrid>
</ViewWindow>
