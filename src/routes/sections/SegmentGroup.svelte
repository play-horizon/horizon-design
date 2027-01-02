<!--
@component
Docs: SegmentGroup. A playground over every prop, every variant at every size, segments with an
icon before their label or an icon alone (named by a tooltip), people and a count after a label or
an icon, segments with a close button, variants as columns, a segment off, the underline variant switching the views of a
page, and every variant in a flex column, as wide as their segments and stretched.
-->
<script lang="ts">
	import { AvatarStack } from '#lib/components/avatar-stack/index.js';
	import { Badge } from '#lib/components/badge/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { SegmentGroup, type SegmentItem } from '#lib/components/segment-group/index.js';
	import MingcuteGridLine from '~icons/mingcute/grid-line';
	import MingcuteListCheckLine from '~icons/mingcute/list-check-line';
	import MingcuteMapLine from '~icons/mingcute/map-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice } from '../playground/controls';

	const variants = ['default', 'solid', 'underline'] as const;
	const sizes = ['sm', 'md', 'lg'] as const;
	const periods = [
		{ value: 'day', label: 'Day' },
		{ value: 'week', label: 'Week' },
		{ value: 'month', label: 'Month' }
	];
	const views = [
		{
			value: 'overview',
			label: 'Overview',
			text: 'What the game is about, its rating and its creator.'
		},
		{
			value: 'servers',
			label: 'Servers',
			text: 'The servers running the game, with their players.'
		},
		{ value: 'updates', label: 'Updates', text: 'What changed in each version of the game.' }
	];

	const layouts = [
		{ value: 'list', label: 'List', icon: list },
		{ value: 'grid', label: 'Grid', icon: grid },
		{ value: 'map', label: 'Map', icon: map }
	];

	let files = $state([
		{ value: 'main', label: 'Main' },
		{ value: 'levels', label: 'Levels' },
		{ value: 'sounds', label: 'Sounds' }
	]);

	const people = [
		{ id: 'ada', name: 'Ada Lovelace', initials: 'AL' },
		{ id: 'grace', name: 'Grace Hopper', initials: 'GH' }
	];

	let view = $state<string | null>('overview');
	const viewText = $derived(views.find((v) => v.value === view)?.text);
</script>

{#snippet list()}<MingcuteListCheckLine aria-hidden="true" />{/snippet}
{#snippet grid()}<MingcuteGridLine aria-hidden="true" />{/snippet}
{#snippet map()}<MingcuteMapLine aria-hidden="true" />{/snippet}
{#snippet layoutEnd(item: SegmentItem)}
	{#if item.value === 'list'}
		<AvatarStack {people} size="xs" label="Viewing now" overflowText={(hidden) => `+${hidden}`} />
	{:else if item.value === 'map'}
		<Badge size="sm">3</Badge>
	{/if}
{/snippet}

<div class="grid gap-4">
	<Playground
		controls={{
			variant: choice(variants),
			size: choice(sizes, 'md'),
			orientation: choice(['horizontal', 'vertical'] as const),
			icons: choice(['none', 'before the label', 'alone'] as const),
			itemEnd: boolean(),
			disabledItem: boolean(),
			disabled: boolean()
		}}
	>
		{#snippet example(values)}
			<SegmentGroup
				variant={values.variant}
				size={values.size}
				orientation={values.orientation}
				disabled={values.disabled}
				itemEnd={values.itemEnd ? layoutEnd : undefined}
				defaultValue="list"
				aria-label="Layout"
				items={layouts.map((layout) => ({
					value: layout.value,
					label: layout.label,
					disabled: values.disabledItem && layout.value === 'map',
					...(values.icons === 'alone'
						? { icon: layout.icon, iconOnly: true as const }
						: { icon: values.icons === 'none' ? undefined : layout.icon })
				}))}
			/>
		{/snippet}
	</Playground>
	{#each variants as variant (variant)}
		<Card title={{ default: 'Default', solid: 'Solid', underline: 'Underline' }[variant]}>
			<div class="flex flex-wrap items-end gap-6">
				{#each sizes as size (size)}
					<SegmentGroup
						{variant}
						{size}
						defaultValue="day"
						aria-label="Period ({size})"
						items={periods}
					/>
				{/each}
				{#if variant === 'solid'}
					<SegmentGroup
						{variant}
						defaultValue="list"
						aria-label="Layout (solid)"
						items={layouts.map((layout) => ({ ...layout, iconOnly: true }))}
					/>
				{/if}
			</div>
		</Card>
	{/each}
	<Card
		title="With icons"
		description="An icon before each label, or alone: then the label is its tooltip and its name."
	>
		<div class="flex flex-wrap items-end gap-6">
			<SegmentGroup defaultValue="list" aria-label="Layout" items={layouts} />
			{#each sizes as size (size)}
				<SegmentGroup
					{size}
					defaultValue="list"
					aria-label="Layout ({size})"
					items={layouts.map((layout) => ({ ...layout, iconOnly: true }))}
				/>
			{/each}
		</div>
	</Card>
	<Card
		title="After the label"
		description="Avatars or a badge after a segment's label or icon, out of its accessible name."
	>
		<div class="flex flex-wrap items-end gap-6">
			<SegmentGroup
				defaultValue="list"
				aria-label="Layout (with people)"
				items={layouts}
				itemEnd={layoutEnd}
			/>
			<SegmentGroup
				defaultValue="list"
				aria-label="Layout (icons with people)"
				items={layouts.map((layout) => ({ ...layout, iconOnly: true }))}
				itemEnd={layoutEnd}
			/>
		</div>
	</Card>
	<Card
		title="With close buttons"
		description="A row of tabs, each closed by its button or a middle click, chosen or not; the app removes it."
	>
		<SegmentGroup
			variant="underline"
			defaultValue="main"
			aria-label="Open files"
			items={files}
			onItemClose={({ value }) => (files = files.filter((file) => file.value !== value))}
			itemCloseLabel={({ label }) => `Close ${label}`}
		/>
	</Card>
	<Card
		title="Vertical"
		description="orientation vertical makes a column, which aria-orientation says."
	>
		<div class="flex flex-wrap items-start gap-6">
			<SegmentGroup
				orientation="vertical"
				defaultValue="day"
				aria-label="Period (vertical)"
				items={periods}
			/>
			{#each sizes as size (size)}
				<SegmentGroup
					orientation="vertical"
					variant="solid"
					{size}
					defaultValue="day"
					aria-label="Period (vertical, solid, {size})"
					items={periods}
				/>
			{/each}
			<SegmentGroup
				orientation="vertical"
				variant="underline"
				defaultValue="overview"
				aria-label="Game page (vertical)"
				items={views}
			/>
		</div>
	</Card>
	<Card
		title="A segment off"
		description="Dimmed, it can't be chosen but stays focusable: the arrow keys reach it, and its tooltip names it."
	>
		<SegmentGroup
			defaultValue="grid"
			aria-label="Layout (one off)"
			items={layouts.map((layout) => ({
				...layout,
				iconOnly: true,
				disabled: layout.value === 'map'
			}))}
		/>
	</Card>
	<Card
		title="Views of a page"
		description="The underline variant switches the views of a page: the page renders the view of the value."
	>
		<SegmentGroup variant="underline" aria-label="Game page" items={views} bind:value={view} />
		<p class="mt-3 text-sm text-fg-2">{viewText}</p>
	</Card>
	<Card
		title="In a column"
		description="As wide as its segments; the class w-full stretches it, the underline's line with it."
	>
		<div class="flex w-80 max-w-full flex-col gap-3" data-testid="column">
			{#each variants as variant (variant)}
				<SegmentGroup
					{variant}
					defaultValue="day"
					aria-label="Period ({variant})"
					items={periods}
				/>
				<SegmentGroup
					{variant}
					class="w-full"
					defaultValue="day"
					aria-label="Period ({variant}, stretched)"
					items={periods}
				/>
			{/each}
		</div>
	</Card>
</div>
