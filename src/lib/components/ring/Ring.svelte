<!--
@component
The ring `CircularProgress` and `AngleSlider`'s `ring` variant draw: a track, in the border colour
like `Slider`'s, that fills clockwise from the top up to `turn` (0 to 1 of a full turn), with round
ends, in `tone` (the primary colour, or the danger colour for an invalid value). The fill is a conic
gradient drawn as a ring by a radial mask (which reads only the alpha of its colours), and each end
of the fill is a dot as wide as the ring, centred on the ring's middle line, which rounds it. It
fills its positioned parent and is hidden from assistive technology: the parent names and announces
the value.
-->
<script lang="ts">
	let {
		turn,
		thickness,
		tone = 'primary'
	}: {
		/** How much of the ring is filled, from 0 (none) to 1 (all of it). */
		turn: number;
		/** The ring's thickness, in pixels. */
		thickness: number;
		/** The fill's colour: `danger` for an invalid value. */
		tone?: 'primary' | 'danger';
	} = $props();
</script>

{#snippet cap(angle: number)}
	<div class="absolute inset-0" style:rotate="{angle}turn" data-slot="ring-cap">
		<div
			class={[
				'absolute top-0 left-1/2 -translate-x-1/2 rounded-full',
				tone === 'danger' ? 'bg-danger' : 'bg-primary'
			]}
			style:width="{thickness}px"
			style:height="{thickness}px"
		></div>
	</div>
{/snippet}

<div aria-hidden="true" class="pointer-events-none absolute inset-0" data-slot="ring">
	<div
		class="absolute inset-0 rounded-full"
		style:background="conic-gradient(var(--{tone}) {turn}turn, var(--border) 0)"
		style:mask="radial-gradient(farthest-side, transparent calc(100% - {thickness}px - 0.5px),
		currentColor calc(100% - {thickness}px))"
	></div>
	{#if turn > 0}
		{@render cap(0)}
		{@render cap(turn)}
	{/if}
</div>
