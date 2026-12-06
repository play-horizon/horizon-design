<!--
@component
A horizontal progress bar (Ark Progress), with its label and an optional value. `label`, required,
names the bar, and shows above it unless `hideLabel` keeps it for assistive technology only. Its
track is drawn in the border colour, like `Slider`'s, so it shows on a card as on the page, and a
value outside `min` and `max` is clamped.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Progress } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';

	let {
		class: className = '',
		label,
		hideLabel = false,
		showValue = false,
		children,
		value,
		min = 0,
		max = 100,
		...rest
	}: {
		/** Classes added to the root, around the label and the bar. */
		class?: string;
		/** What is progressing, such as "Upload": the bar's accessible name, shown above it. */
		label: string;
		/** Keeps `label` for assistive technology only, without showing it. */
		hideLabel?: boolean;
		/** Shows the value as a percentage, beside the label. */
		showValue?: boolean;
		/** Content between the label and the bar. */
		children?: Snippet;
		/** How far it has gone, from `min` to `max`; a value outside them is clamped. */
		value: number;
		/** The value of a task not started. */
		min?: number;
		/** The value of a finished task. */
		max?: number;
		/** Other props of Ark's `Progress.Root`. */
		[key: string]: unknown;
	} = $props();

	const clamped = $derived(Math.min(Math.max(value, min), max));
</script>

<Progress.Root
	value={clamped}
	{min}
	{max}
	class={cn('flex w-full flex-col gap-2', className)}
	data-slot="progress"
	{...rest}
>
	{#if !hideLabel || showValue}
		<div class="flex items-center justify-between gap-2">
			{#if !hideLabel}
				<Progress.Label class="text-sm font-medium" data-slot="progress-label">
					{label}
				</Progress.Label>
			{/if}
			{#if showValue}
				<Progress.ValueText
					class="ml-auto text-sm text-muted tabular-nums"
					data-slot="progress-value"
				/>
			{/if}
		</div>
	{/if}
	{@render children?.()}
	<Progress.Track
		class="relative h-2 w-full overflow-hidden rounded-full bg-border"
		aria-label={label}
	>
		<Progress.Range class="h-full rounded-r-full bg-primary transition-all" />
	</Progress.Track>
</Progress.Root>
