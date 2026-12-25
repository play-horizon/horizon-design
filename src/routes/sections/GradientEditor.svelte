<!--
@component
Docs: GradientEditor. A playground over its states (disabled, at most four stops) on a gradient of
three stops, one translucent, whose stops, last committed change and selected stop are written
under it; then a gradient of one stop, which can't lose it.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { GradientEditor, type GradientStop } from '#lib/editor/gradient-editor/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean } from '../playground/controls';

	const labels = {
		gradient: 'Colour over life',
		stop: (index: number) => `Stop ${index + 1}`,
		stopValue: (at: number) => `${Math.round(at * 100)}%`,
		position: 'Position',
		add: 'Add a stop',
		remove: 'Remove the stop',
		color: {
			trigger: 'Choose a colour',
			area: 'Saturation and brightness',
			areaRoleDescription: '2D slider',
			areaValue: (saturation: number, brightness: number) =>
				`Saturation ${saturation}, brightness ${brightness}`,
			hue: 'Hue',
			hueValue: (hue: number) => `${hue} degrees`,
			alpha: 'Opacity',
			alphaValue: (alpha: number) => `${Math.round(alpha * 100)}%`,
			hex: 'Hex',
			swatch: (color: string) => `Use ${color}`,
			formats: 'Colour values',
			format: (format: string) => format,
			copy: (value: string, copied: boolean) => (copied ? 'Copied' : `Copy ${value}`)
		}
	};

	let fire = $state<GradientStop[]>([
		{ at: 0, color: { r: 1, g: 0.9, b: 0.4, a: 1 } },
		{ at: 0.5, color: { r: 1, g: 0.35, b: 0.1, a: 1 } },
		{ at: 1, color: { r: 0.3, g: 0.3, b: 0.3, a: 0 } }
	]);
	let committed = $state('Nothing committed');
	let selected = $state(0);
	let single = $state<GradientStop[]>([{ at: 0.5, color: { r: 0.2, g: 0.6, b: 1, a: 1 } }]);

	/** The stops as text: each point in percent and its colour's channels. */
	function describe(stops: GradientStop[]): string {
		return stops
			.map(
				({ at, color }) =>
					`${Math.round(at * 100)}% ${[color.r, color.g, color.b, color.a].map((c) => c.toFixed(2)).join(' ')}`
			)
			.join(' · ');
	}
</script>

<div class="grid gap-4">
	<Playground controls={{ disabled: boolean(), atMostFour: boolean() }}>
		{#snippet example(values)}
			<div class="grid w-full max-w-sm gap-2">
				<GradientEditor
					bind:value={fire}
					bind:selected
					{labels}
					disabled={values.disabled}
					maxStops={values.atMostFour ? 4 : Infinity}
					onValueCommit={(stops) => (committed = describe(stops))}
				/>
				<p class="text-xs text-muted" data-slot="gradient-editor-value">{describe(fire)}</p>
				<p class="text-xs text-muted" data-slot="gradient-editor-committed">{committed}</p>
				<p class="text-xs text-muted" data-slot="gradient-editor-selected">
					Selected: {labels.stop(selected)}
				</p>
			</div>
		{/snippet}
	</Playground>
	<Card
		title="One stop"
		description="A gradient of one colour, which keeps its last stop: its remove button is off."
	>
		<GradientEditor bind:value={single} {labels} class="max-w-sm" />
	</Card>
</div>
