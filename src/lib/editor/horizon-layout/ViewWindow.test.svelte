<!--
@component
Test fixture of `ViewWindow`: a view holding one of each kind of overlay, as an app wraps it, in a
sidebar narrowed to its icons for the tooltips of its items.
-->
<script lang="ts">
	import { Combobox } from '#lib/components/combobox/index.js';
	import { ColorPicker } from '#lib/components/color-picker/index.js';
	import { ContextMenu } from '#lib/components/context-menu/index.js';
	import { DatePicker } from '#lib/components/date-picker/index.js';
	import { Dialog } from '#lib/components/dialog/index.js';
	import { Drawer } from '#lib/components/drawer/index.js';
	import { HoverCard, HoverCardGroup, HoverCardTrigger } from '#lib/components/hover-card/index.js';
	import { IconButton } from '#lib/components/icon-button/index.js';
	import { Menu, MenuItem } from '#lib/components/menu/index.js';
	import { Popover } from '#lib/components/popover/index.js';
	import { Select } from '#lib/components/select/index.js';
	import { Sidebar, SidebarItem } from '#lib/components/sidebar/index.js';
	import { propertyGridLabels } from '../../../test/property-grid-labels';
	import ViewWindow from './ViewWindow.svelte';

	const items = [{ label: 'Rally', value: 'rally' }];
</script>

<ViewWindow>
	<Menu>
		{#snippet trigger()}Add{/snippet}
		<MenuItem value="cube">Cube</MenuItem>
	</Menu>
	<Select label="Mode" {items} />
	<Combobox
		label="Game"
		{items}
		emptyText="No game"
		translations={{ triggerLabel: 'Show games' }}
	/>
	<Dialog title="Rename" closeLabel="Close">
		{#snippet trigger()}Rename{/snippet}
		<input aria-label="Name" />
	</Dialog>
	<Drawer title="Filters" closeLabel="Close">
		{#snippet trigger()}Filter{/snippet}
	</Drawer>
	<Popover title="Share" closeLabel="Close">
		{#snippet trigger()}Share{/snippet}
		<input aria-label="Link" />
	</Popover>
	<ContextMenu label="Object" groups={[{ id: 'edit', items: [{ id: 'copy', label: 'Copy' }] }]}>
		Object
	</ContextMenu>
	<ColorPicker label="Tint" labels={propertyGridLabels.color} />
	<DatePicker
		label="Release date"
		placeholder="dd/mm/yyyy"
		translations={{
			trigger: (open) => (open ? 'Hide days' : 'Show days'),
			content: 'Days',
			dayCell: (state) => state.valueText,
			prevTrigger: () => 'Before',
			nextTrigger: () => 'After',
			viewTrigger: () => 'Change view',
			contentRoleDescription: 'date picker',
			tableRoleDescription: (view) => view,
			visibleRange: (start, end) => `${start} to ${end}`
		}}
	/>
	<HoverCard triggerClass="card">
		{#snippet trigger()}Studio{/snippet}
		<p>About the studio</p>
	</HoverCard>
	<HoverCardGroup>
		<HoverCardTrigger value="rally">
			{#snippet asTrigger(props)}<button type="button" {...props}>Rally</button>{/snippet}
		</HoverCardTrigger>
		{#snippet card(value)}<p>About {value}</p>{/snippet}
	</HoverCardGroup>
	<Sidebar collapsed label="Main"><SidebarItem label="Home" /></Sidebar>
	<IconButton label="Star"><span aria-hidden="true">*</span></IconButton>
</ViewWindow>
