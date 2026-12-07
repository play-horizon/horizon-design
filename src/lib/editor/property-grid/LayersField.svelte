<!--
@component
A 32-bit layer mask as 32 toggles, numbered 1 to 32 in rows of eight (four under the touch
densities, where each toggle is a 48 px target): a toggle is pressed (`aria-pressed`, in the
primary tint) while its layer's bit is set, and a press commits the mask with that bit flipped.
Layer 1 is bit 0. Each toggle shows its number and is named by `layerLabel`.
-->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';

	let {
		value,
		layerLabel,
		disabled = false,
		onValueCommit
	}: {
		/** The mask. */
		value: number;
		/** A toggle's accessible name, from its layer's number, such as `Layer ${layer}`. */
		layerLabel: (layer: number) => string;
		/** Turns the toggles off. */
		disabled?: boolean;
		/** Called with the new mask after a toggle is pressed. */
		onValueCommit: (value: number) => void;
	} = $props();

	const layers = Array.from({ length: 32 }, (_, index) => index + 1);

	function isSet(layer: number): boolean {
		return (value & (1 << (layer - 1))) !== 0;
	}

	function toggle(layer: number) {
		// `>>> 0` keeps the mask unsigned: bit 31 set is 2³¹, not a negative number.
		onValueCommit((value ^ (1 << (layer - 1))) >>> 0);
	}
</script>

<!-- The row's group, named by the field's label, holds the toggles. -->
<div
	data-slot="layers-field"
	class="grid w-fit grid-cols-8 gap-0.5 py-0.5 touch:grid-cols-4 touch:gap-0"
>
	{#each layers as layer (layer)}
		<button
			type="button"
			aria-label={layerLabel(layer)}
			aria-pressed={isSet(layer)}
			{disabled}
			class={cn(
				'flex size-5 items-center justify-center rounded-xs border text-2xs tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-50 touch:size-touch-target',
				focusRing.control,
				isSet(layer)
					? 'border-primary-border bg-primary-subtle text-fg'
					: 'border-border bg-sunken text-muted hover:border-border-strong hover:text-fg'
			)}
			onclick={() => toggle(layer)}
		>
			{layer}
		</button>
	{/each}
</div>
