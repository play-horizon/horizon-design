<!--
@component
A slider to pick a value, or a range with one thumb per value (Ark Slider). `value` binds the
values; without it, Ark's `defaultValue` sets the first ones, and their count sets the thumbs'.
`label`, required, names the thumbs, and shows above the track unless `hideLabel` keeps it for
assistive technology only; `description` is a help text under the track, which describes the
thumbs. Ark's `orientation="vertical"` stands it up, 160 px tall or the height of the root's classes;
`disabled` dims it and `readOnly` keeps its values. A long label wraps, the values staying on one
line beside it. The thumbs show a grab cursor and a soft ring under the pointer, and the control
focus ring (`focusRing.control`) on keyboard focus; a click on the label moves the focus to the
first thumb without it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Slider, type SliderValueChangeDetails } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { useDescribedBy } from '../field/described-by.js';

	let {
		class: className = '',
		label,
		hideLabel = false,
		description,
		showValue = false,
		children,
		value = $bindable(),
		onValueChange,
		...rest
	}: {
		/** Classes added to the root, around the label and the track. */
		class?: string;
		/** The slider's label, such as "Volume", which names its thumbs. */
		label: string;
		/** Keeps `label` for assistive technology only, without showing it. */
		hideLabel?: boolean;
		/** A help text under the track, which describes each thumb to assistive technology. */
		description?: string;
		/** Shows the values beside the label. */
		showValue?: boolean;
		/** Content between the label and the track. */
		children?: Snippet;
		/** The values, one per thumb: `[40]` for one value, `[20, 80]` for a range. */
		value?: number[];
		/** Called on every change of the values, after `value` is updated. */
		onValueChange?: (details: SliderValueChangeDetails) => void;
		/** Other props of Ark's `Slider.Root`. */
		[key: string]: unknown;
	} = $props();

	const id = $props.id();
	const descriptionId = `${id}-description`;
	const describedBy = useDescribedBy(() => (description ? descriptionId : undefined));

	/**
	 * A click on the label focuses the first thumb, as Ark does after it, but without the focus
	 * ring, which Chromium would draw for a focus moved by script: the pointer, not the keyboard,
	 * moved it. A click from assistive technology (`detail` 0) is left to Ark, ring included.
	 */
	function focusThumbQuietly(event: MouseEvent & { currentTarget: HTMLElement }) {
		if (event.detail === 0) return;
		event.currentTarget
			.closest('[data-slot="slider"]')
			?.querySelector<HTMLElement>('[data-part="thumb"]')
			?.focus({ focusVisible: false });
	}
</script>

<Slider.Root
	class={cn(
		'relative flex w-full touch-none flex-col gap-2 select-none data-disabled:opacity-50 data-[orientation=vertical]:w-auto',
		className
	)}
	data-slot="slider"
	{value}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	{...rest}
>
	{#if hideLabel}
		<Slider.Label class="sr-only" data-slot="slider-label">{label}</Slider.Label>
	{/if}
	{#if !hideLabel || showValue}
		<div class="flex items-center justify-between gap-2">
			{#if !hideLabel}
				<Slider.Label
					class="min-w-0 text-sm font-medium"
					data-slot="slider-label"
					onclick={focusThumbQuietly}
				>
					{label}
				</Slider.Label>
			{/if}
			{#if showValue}
				<Slider.ValueText
					class="shrink-0 text-sm whitespace-nowrap text-muted tabular-nums"
					data-slot="slider-value"
				/>
			{/if}
		</div>
	{/if}
	{@render children?.()}
	<Slider.Control
		class="relative flex w-full items-center data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-1 data-[orientation=vertical]:flex-col touch:min-h-touch-target touch:min-w-touch-target"
	>
		<Slider.Track
			class="relative h-1.5 w-full grow overflow-hidden rounded-full bg-border data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-1.5"
		>
			<Slider.Range
				class="absolute h-full bg-primary data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full"
			/>
		</Slider.Track>
		<Slider.Context>
			{#snippet render(api)}
				{#each api().value.map((_, index) => index) as index (index)}
					<Slider.Thumb
						{index}
						aria-describedby={describedBy()}
						class={cn(
							'block size-4 cursor-grab rounded-full border border-primary-strong bg-paper shadow-sm transition-shadow hover:ring-4 hover:ring-primary/15 active:cursor-grabbing data-disabled:pointer-events-none data-readonly:cursor-default',
							focusRing.control
						)}
					>
						<Slider.HiddenInput />
					</Slider.Thumb>
				{/each}
			{/snippet}
		</Slider.Context>
	</Slider.Control>
	{#if description}
		<p id={descriptionId} class="text-xs text-muted" data-slot="slider-description">
			{description}
		</p>
	{/if}
</Slider.Root>
