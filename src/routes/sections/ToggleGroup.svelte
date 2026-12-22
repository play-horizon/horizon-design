<!--
@component
Docs: ToggleGroup. A playground over every prop, then icon items named by their tooltips, items with
an icon and a label, text items, a column, an item off, and a group in a flex column, as wide as its
items and stretched. Each pressed item is raised in place;
for one choice, use SegmentGroup.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { ToggleGroup } from '#lib/components/toggle-group/index.js';
	import MingcuteBoldLine from '~icons/mingcute/bold-line';
	import MingcuteItalicLine from '~icons/mingcute/italic-line';
	import MingcuteUnderlineLine from '~icons/mingcute/underline-line';
	import MingcuteGame2Line from '~icons/mingcute/game-2-line';
	import MingcuteUser3Line from '~icons/mingcute/user-3-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice } from '../playground/controls';

	const styles = [
		{ value: 'bold', label: 'Bold', icon: bold },
		{ value: 'italic', label: 'Italic', icon: italic },
		{ value: 'underline', label: 'Underline', icon: underline }
	];
	const servers = [
		{ value: 'open', label: 'Open' },
		{ value: 'full', label: 'Full' },
		{ value: 'private', label: 'Private' }
	];
</script>

{#snippet bold()}<MingcuteBoldLine aria-hidden="true" />{/snippet}
{#snippet italic()}<MingcuteItalicLine aria-hidden="true" />{/snippet}
{#snippet underline()}<MingcuteUnderlineLine aria-hidden="true" />{/snippet}
{#snippet games()}<MingcuteGame2Line aria-hidden="true" />{/snippet}
{#snippet people()}<MingcuteUser3Line aria-hidden="true" />{/snippet}

<div class="grid gap-4">
	<Playground
		controls={{
			icons: choice(['alone', 'before the label', 'none'] as const),
			disabledItem: boolean(),
			disabled: boolean(),
			orientation: choice(['horizontal', 'vertical'] as const),
			loopFocus: boolean(true)
		}}
	>
		{#snippet example(values)}
			<ToggleGroup
				aria-label="Text style"
				disabled={values.disabled}
				orientation={values.orientation}
				loopFocus={values.loopFocus}
				value={['bold']}
				items={styles.map((style) => ({
					value: style.value,
					label: style.label,
					disabled: values.disabledItem && style.value === 'underline',
					...(values.icons === 'alone'
						? { icon: style.icon, iconOnly: true as const }
						: { icon: values.icons === 'none' ? undefined : style.icon })
				}))}
			/>
		{/snippet}
	</Playground>
	<div class="grid gap-4 md:grid-cols-3">
		<Card title="Icons" description="Each label is its icon's tooltip and name.">
			<ToggleGroup
				aria-label="Text style"
				value={['bold', 'italic']}
				items={styles.map((style) => ({ ...style, iconOnly: true as const }))}
			/>
		</Card>
		<Card title="Icons and labels" description="Each pressed item is raised.">
			<ToggleGroup
				aria-label="Search in"
				value={['games']}
				items={[
					{ value: 'games', label: 'Games', icon: games },
					{ value: 'people', label: 'People', icon: people }
				]}
			/>
		</Card>
		<Card title="Text items" description="No icon, no tooltip.">
			<ToggleGroup aria-label="Servers" value={['open']} items={servers} />
		</Card>
		<Card
			title="Vertical"
			description="orientation vertical makes a column, which Up and Down move along."
		>
			<ToggleGroup
				aria-label="Filters"
				orientation="vertical"
				value={['online']}
				items={[
					{ value: 'online', label: 'Online' },
					{ value: 'friends', label: 'Friends' },
					{ value: 'favourites', label: 'Favourites' }
				]}
			/>
		</Card>
		<Card
			title="An item off"
			description="Dimmed, it stays focusable: the arrow keys reach it, and its tooltip names it."
		>
			<ToggleGroup
				aria-label="Text style"
				value={['bold']}
				items={styles.map((style) => ({
					...style,
					iconOnly: true as const,
					disabled: style.value === 'underline'
				}))}
			/>
		</Card>
		<Card title="In a column" description="As wide as its items; the class w-full stretches it.">
			<div class="flex w-80 max-w-full flex-col gap-3" data-testid="column">
				<ToggleGroup aria-label="Servers (in a column)" value={['open']} items={servers} />
				<ToggleGroup
					class="w-full"
					aria-label="Servers (stretched)"
					value={['open']}
					items={servers}
				/>
			</div>
		</Card>
	</div>
</div>
