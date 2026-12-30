<!--
@component
Docs: Toggle. A playground over every prop (variant, size, its text with or without an icon,
pressed and disabled), then every variant off and on (`art` over game art), every size, and the
disabled state, pressed and not. An icon-only toggle is an `IconToggle`.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { Toggle } from '#lib/components/toggle/index.js';
	import MingcuteUser3Line from '~icons/mingcute/user-3-line';
	import MingcuteHeartLine from '~icons/mingcute/heart-line';
	import { art } from '../examples';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';

	const variants = ['default', 'ghost', 'art', 'floating'] as const;
	const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
	// The variants drawn on the card; `art` and `floating` have their own card, over game art.
	const cardVariants = [
		{ variant: 'default', name: 'Default' },
		{ variant: 'ghost', name: 'Ghost' }
	] as const;
</script>

<div class="grid gap-4">
	<Playground
		controls={{
			label: text('Online only'),
			icon: boolean(true),
			variant: choice(variants, 'default'),
			size: choice(sizes, 'md'),
			pressed: boolean(),
			disabled: boolean()
		}}
	>
		{#snippet example(values)}
			<Toggle
				variant={values.variant}
				size={values.size}
				pressed={values.pressed}
				disabled={values.disabled}
			>
				{#if values.icon}<MingcuteUser3Line aria-hidden="true" />{/if}
				{values.label}
			</Toggle>
		{/snippet}
	</Playground>
	<Card
		title="Variants"
		description="Button's looks that suit a toggle, each shown off and on; pressed, a toggle is tinted, and its border takes the full colour under the pointer."
	>
		<div class="flex flex-wrap items-center gap-2">
			{#each cardVariants as { variant, name } (variant)}
				<Toggle {variant}>{name}</Toggle>
				<Toggle {variant} pressed>{name}, on</Toggle>
			{/each}
		</div>
	</Card>
	<Card title="Over game art" description="The art variant stays readable over any art.">
		<div
			class="flex h-28 items-start gap-2 rounded-lg bg-cover bg-center p-3"
			style:background-image="url({art.skyline})"
		>
			<Toggle size="sm" variant="art"><MingcuteHeartLine aria-hidden="true" />Art</Toggle>
			<Toggle size="sm" variant="art" pressed>
				<MingcuteHeartLine aria-hidden="true" />Art, on
			</Toggle>
		</div>
	</Card>
	<Card title="Sizes">
		<div class="flex flex-wrap items-center gap-2">
			{#each sizes as size (size)}
				<Toggle {size}>Size {size}</Toggle>
			{/each}
		</div>
	</Card>
	<Card title="Disabled">
		<div class="flex flex-wrap items-center gap-2">
			<Toggle disabled>Off</Toggle>
			<Toggle disabled pressed>On</Toggle>
		</div>
	</Card>
</div>
