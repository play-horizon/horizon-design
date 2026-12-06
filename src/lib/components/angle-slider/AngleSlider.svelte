<!--
@component
A circular control that picks an angle in degrees (Ark AngleSlider), from 0 to 359, with 0 at the
top and angles growing clockwise. `variant` draws it: `dial`, a disc whose needle points from its
centre to the angle, the angle written under it; or `ring`, a ring that fills clockwise from the
top, with a round start, up to its thumb, the angle written in its centre when the circle inside
the thumb's path is at least 37 px across (a `size` of 59 with the default `thickness`): a smaller
ring only announces it. A press anywhere on the dial or the ring turns it to the pointer, and a
drag keeps the needle or the thumb under the pointer. `label` is its accessible name and
`valueText` its spoken value; the arrow keys turn it by `step` (ten steps with Shift), ArrowUp and
ArrowRight raising the angle and ArrowDown and ArrowLeft lowering it, as the ARIA slider pattern
says. The keyboard focus draws the control focus ring around it. Disabled, it is faded to 0.5;
disabled or `readOnly`, it ignores the pointer, the ring's thumb too; invalid, it is drawn in the
danger colour (the dial's rim, the ring's fill).
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	/** The props both variants take. */
	interface CommonProps {
		/** Classes merged onto the root. */
		class?: string;
		/** The dial's or the ring's diameter, in pixels. */
		size?: number;
		/** The control's accessible name, such as "Rotation", read by assistive technology only. */
		label: string;
		/**
		 * Formats an angle for display and for assistive technology, such as 45 as "45°"; the app
		 * gives it so the unit goes through its translations.
		 */
		valueText: (value: number) => string;
		/**
		 * Writes the angle (under the dial, or in the ring's centre where it fits); it is announced
		 * either way.
		 */
		showValue?: boolean;
		/** How many degrees an arrow key turns it. */
		step?: number;
		/** Draws it in the danger colour, for an angle the app refuses. */
		invalid?: boolean;
		/** Turns it off: faded, it takes neither the pointer nor the keyboard. */
		disabled?: boolean;
		/** Shows the angle without letting it turn: it stays focusable, and ignores the pointer. */
		readOnly?: boolean;
		/** The angle in degrees, 0 to 359 (bindable); when unset, `defaultValue` gives the first one. */
		value?: number;
		/** Called with the new angle while it turns. */
		onValueChange?: (details: { value: number }) => void;
		/** Content under it, such as presets. */
		children?: Snippet;
		/** Other props of Ark's `AngleSlider.Root`, such as `defaultValue`. */
		[key: string]: unknown;
	}

	/** The props of a dial: a disc and its needle. */
	interface DialProps extends CommonProps {
		/** `dial` (the default): a disc whose needle points to the angle. */
		variant?: 'dial';
		thickness?: never;
	}

	/** The props of a ring: a ring that fills up to its thumb. */
	interface RingProps extends CommonProps {
		/** `ring`: a ring that fills clockwise from the top up to its thumb. */
		variant: 'ring';
		/** The ring's thickness, in pixels. */
		thickness?: number;
	}

	/** The props of `AngleSlider`: a dial's, or a ring's. */
	export type AngleSliderProps = DialProps | RingProps;
</script>

<script lang="ts">
	import { AngleSlider } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import Ring from '../ring/Ring.svelte';
	import { turnVerticalArrowKeys } from './vertical-arrow-keys';

	let {
		class: className = '',
		variant = 'dial',
		size = 120,
		thickness = 6,
		label,
		valueText,
		showValue = true,
		step = 1,
		invalid = false,
		disabled = false,
		readOnly = false,
		value = $bindable(),
		onValueChange,
		children,
		...rest
	}: AngleSliderProps = $props();

	const ringRadius = $derived(size / 2 - thickness / 2);
	const thumbSize = $derived(Math.max(thickness + 8, 16));
	// "359°" in the centre's text-sm is 32 × 18 px: its corners are 18.4 px from the centre, so it
	// stays clear of the thumb, wherever the thumb is, in a circle 37 px across.
	const valueFitsRing = $derived(size - thickness - thumbSize >= 37);
	const interactive = $derived(!disabled && !readOnly);

	/**
	 * A press on the control focuses the thumb, as Ark does a frame later, without the focus ring.
	 * The press's default would first move the focus to the page (nothing it hits is focusable),
	 * and Chromium draws the ring for Ark's focus moved by script from there; prevented, the thumb
	 * keeps the focus given here, which Ark's call leaves as it is.
	 */
	function focusThumbQuietly(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button !== 0 || event.currentTarget.hasAttribute('data-readonly')) return;
		event.preventDefault();
		event.currentTarget
			.querySelector<HTMLElement>('[data-part="thumb"]')
			?.focus({ preventScroll: true, focusVisible: false });
	}
</script>

<AngleSlider.Root
	class={cn(
		'flex flex-col items-center gap-3 data-disabled:pointer-events-none data-disabled:opacity-50',
		className
	)}
	data-slot="angle-slider"
	data-variant={variant}
	{step}
	{invalid}
	{disabled}
	{readOnly}
	{value}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	{...rest}
>
	<AngleSlider.Label class="sr-only">{label}</AngleSlider.Label>
	<AngleSlider.Context>
		{#snippet render(context)}
			{@const slider = context()}
			{@const text = valueText(slider.value)}
			<!-- The thumb covers the control (Ark turns it around the centre) but takes no pointer
			     but the ring's dot: a press on the control turns it to the pointer, where a press on
			     the thumb would turn it by the angle the pointer moves from there. -->
			<AngleSlider.Control
				class={cn(
					'group/angle-slider-control relative shrink-0 cursor-grab rounded-full active:cursor-grabbing data-readonly:cursor-default',
					variant === 'dial' && 'border-2 border-border bg-hover data-invalid:border-danger'
				)}
				data-slot="angle-slider-control"
				style="width: {size}px; height: {size}px;"
				onpointerdown={focusThumbQuietly}
			>
				{#if variant === 'ring'}
					<Ring turn={slider.value / 360} {thickness} tone={invalid ? 'danger' : 'primary'} />
				{/if}
				<!-- Zag announces a maximum of 360, but clamps the angle to 359. Over the dial's rim
				     too, so its focus ring is drawn around the whole dial. -->
				<AngleSlider.Thumb
					class={cn(
						'pointer-events-none absolute rounded-full',
						variant === 'dial' ? '-inset-0.5' : 'inset-0',
						focusRing.control
					)}
					data-slot="angle-slider-thumb"
					aria-valuemax={359}
					aria-valuetext={text}
					onkeydowncapture={turnVerticalArrowKeys}
				>
					{#if variant === 'dial'}
						<!-- Drawn pointing up, at angle 0: the thumb rotates by the angle around the centre. -->
						<div
							class="absolute w-0.5 rounded-full bg-primary"
							data-slot="angle-slider-needle"
							style="height: calc({size / 2}px - 12px); bottom: 50%; left: calc(50% - 1px);"
						></div>
						<div
							class="absolute top-1/2 left-1/2 size-3 -translate-1/2 rounded-full bg-primary"
						></div>
					{:else}
						<!-- The dot alone takes the pointer, so a press on it drags it from where it is; a
						     ring that can't turn leaves it out, and shows no hover or press on it. -->
						<span
							class={[
								'absolute rounded-full bg-paper shadow-sm ring-2 ring-border transition-all',
								interactive &&
									'pointer-events-auto group-active/angle-slider-control:scale-110 group-active/angle-slider-control:ring-[3px] group-active/angle-slider-control:ring-primary/30 hover:ring-[3px]'
							]}
							data-slot="angle-slider-ring-thumb"
							style="width: {thumbSize}px; height: {thumbSize}px; inset-block-start: calc(50% - {ringRadius}px - {thumbSize /
								2}px); inset-inline-start: calc(50% - {thumbSize / 2}px);"
						></span>
					{/if}
				</AngleSlider.Thumb>
				{#if variant === 'ring' && showValue && valueFitsRing}
					<AngleSlider.ValueText
						class="pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 text-sm font-medium tabular-nums"
						data-slot="angle-slider-value"
					>
						{text}
					</AngleSlider.ValueText>
				{/if}
			</AngleSlider.Control>
			{#if variant === 'dial' && showValue}
				<AngleSlider.ValueText
					class="font-mono text-sm font-medium text-fg tabular-nums"
					data-slot="angle-slider-value"
				>
					{text}
				</AngleSlider.ValueText>
			{/if}
		{/snippet}
	</AngleSlider.Context>
	<AngleSlider.HiddenInput />
	{@render children?.()}
</AngleSlider.Root>
