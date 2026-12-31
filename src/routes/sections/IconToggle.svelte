<!--
@component
Docs: IconToggle. A playground over every prop, then a text-style toolbar (a pressed toggle is
tinted, and under the pointer its border takes the full colour), every variant off and on (`art`
over game art), every size, and the disabled state, which keeps its tooltip.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { IconToggle } from '#lib/components/icon-toggle/index.js';
	import MingcuteBoldLine from '~icons/mingcute/bold-line';
	import MingcuteHeartLine from '~icons/mingcute/heart-line';
	import MingcuteItalicLine from '~icons/mingcute/italic-line';
	import MingcuteStrikethroughLine from '~icons/mingcute/strikethrough-line';
	import MingcuteUnderlineLine from '~icons/mingcute/underline-line';
	import { art } from '../examples';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';

	const variants = ['ghost', 'default', 'art', 'floating'] as const;
	const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
	const tools = [
		{ label: 'Bold', Icon: MingcuteBoldLine },
		{ label: 'Italic', Icon: MingcuteItalicLine },
		{ label: 'Underline', Icon: MingcuteUnderlineLine },
		{ label: 'Strikethrough', Icon: MingcuteStrikethroughLine }
	];
</script>

<div class="grid gap-4">
	<Playground
		description="The label is the tooltip and the accessible name."
		controls={{
			label: text('Bold'),
			variant: choice(variants),
			size: choice(sizes, 'md'),
			side: choice(['top', 'bottom', 'left', 'right']),
			pressed: boolean(),
			disabled: boolean()
		}}
	>
		{#snippet example(values)}
			<IconToggle
				label={values.label}
				variant={values.variant}
				size={values.size}
				side={values.side}
				pressed={values.pressed}
				disabled={values.disabled}
			>
				<MingcuteBoldLine aria-hidden="true" />
			</IconToggle>
		{/snippet}
	</Playground>
	<Card title="Toolbar" description="Italic starts pressed.">
		<div class="flex gap-1">
			{#each tools as tool (tool.label)}
				<IconToggle label={tool.label} pressed={tool.label === 'Italic'}>
					<tool.Icon aria-hidden="true" />
				</IconToggle>
			{/each}
		</div>
	</Card>
	<Card title="Variants" description="Ghost and default, each shown off and on.">
		<div class="flex flex-wrap items-center gap-2">
			{#each ['ghost', 'default'] as const as variant (variant)}
				<IconToggle label="Bold ({variant})" {variant}>
					<MingcuteBoldLine aria-hidden="true" />
				</IconToggle>
				<IconToggle label="Bold ({variant}, on)" {variant} pressed>
					<MingcuteBoldLine aria-hidden="true" />
				</IconToggle>
			{/each}
		</div>
	</Card>
	<Card title="Over game art" description="The art variant stays readable over any art.">
		<div
			class="flex h-28 items-start gap-2 rounded-lg bg-cover bg-center p-3"
			style:background-image="url({art.skyline})"
		>
			<IconToggle label="Favourite" variant="art" size="sm">
				<MingcuteHeartLine aria-hidden="true" />
			</IconToggle>
			<IconToggle label="Favourite, on" variant="art" size="sm" pressed>
				<MingcuteHeartLine aria-hidden="true" />
			</IconToggle>
		</div>
	</Card>
	<Card title="Sizes">
		<div class="flex flex-wrap items-center gap-2">
			{#each sizes as size (size)}
				<IconToggle label="Bold ({size})" {size} variant="default">
					<MingcuteBoldLine aria-hidden="true" />
				</IconToggle>
			{/each}
		</div>
	</Card>
	<Card
		title="Disabled"
		description="A disabled icon toggle stays focusable and hoverable: its tooltip still names it."
	>
		<div class="flex flex-wrap items-center gap-2">
			<IconToggle label="Bold" disabled>
				<MingcuteBoldLine aria-hidden="true" />
			</IconToggle>
			<IconToggle label="Italic" disabled pressed>
				<MingcuteItalicLine aria-hidden="true" />
			</IconToggle>
		</div>
	</Card>
</div>
