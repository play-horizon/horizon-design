<!--
@component
Docs: IconButton. A playground over every prop, every variant and size side by side, a tooltip
placed with Ark's options, and the disabled state, which keeps its tooltip.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { IconButton } from '#lib/components/icon-button/index.js';
	import MingcuteDelete2Line from '~icons/mingcute/delete-2-line';
	import MingcuteSettings3Line from '~icons/mingcute/settings-3-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, number, text } from '../playground/controls';

	const variants = [
		'default',
		'primary',
		'tint',
		'ghost',
		'danger',
		'danger-solid',
		'success-solid',
		'warning-solid',
		'art',
		'floating'
	] as const;
	const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
</script>

<div class="grid gap-4">
	<Playground
		description="The label is the tooltip and the accessible name."
		controls={{
			label: text('Settings'),
			variant: choice(variants, 'ghost'),
			size: choice(sizes, 'md'),
			side: choice(['top', 'bottom', 'left', 'right']),
			gutter: number(8, { min: 0, max: 32, step: 2 }),
			disabled: boolean()
		}}
	>
		{#snippet example(values)}
			<IconButton
				label={values.label}
				variant={values.variant}
				size={values.size}
				side={values.side}
				positioning={{ gutter: values.gutter }}
				disabled={values.disabled}
			>
				<MingcuteSettings3Line aria-hidden="true" />
			</IconButton>
		{/snippet}
	</Playground>
	<Card title="Variants">
		<div class="flex flex-wrap items-center gap-2">
			{#each variants as variant (variant)}
				<IconButton label="Delete ({variant})" {variant}>
					<MingcuteDelete2Line aria-hidden="true" />
				</IconButton>
			{/each}
		</div>
	</Card>
	<Card title="Sizes">
		<div class="flex flex-wrap items-center gap-2">
			{#each sizes as size (size)}
				<IconButton label="Settings ({size})" {size} variant="default">
					<MingcuteSettings3Line aria-hidden="true" />
				</IconButton>
			{/each}
		</div>
	</Card>
	<Card
		title="Tooltip position"
		description="positioning takes Ark's options, such as the room left between the button and its tooltip."
	>
		<div class="flex flex-wrap items-center gap-2">
			<IconButton label="Settings, 8 px away">
				<MingcuteSettings3Line aria-hidden="true" />
			</IconButton>
			<IconButton label="Settings, 16 px away" positioning={{ gutter: 16 }}>
				<MingcuteSettings3Line aria-hidden="true" />
			</IconButton>
		</div>
	</Card>
	<Card
		title="Disabled"
		description="A disabled icon button stays focusable and hoverable: its tooltip still names it."
	>
		<div class="flex flex-wrap items-center gap-2">
			<IconButton label="Delete" disabled>
				<MingcuteDelete2Line aria-hidden="true" />
			</IconButton>
			<IconButton label="Settings" variant="default" disabled>
				<MingcuteSettings3Line aria-hidden="true" />
			</IconButton>
		</div>
	</Card>
</div>
