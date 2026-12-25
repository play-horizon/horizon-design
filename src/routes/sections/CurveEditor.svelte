<!--
@component
Docs: CurveEditor. A playground over its states (disabled, at most four points) on a size curve
from 0 to 2 with three points, whose points, last committed change and selected point are written
under it; then a volume fade from 0 to 1, a straight line of two points.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { CurveEditor, type CurvePoint } from '#lib/editor/curve-editor/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean } from '../playground/controls';

	const labels = {
		curve: 'Size over life',
		point: (index: number) => `Point ${index + 1}`,
		pointValue: (at: number, value: number) => `${Math.round(at * 100)}%, ${value.toFixed(2)}`,
		pointRoleDescription: '2D slider',
		at: 'Position',
		value: 'Value',
		add: 'Add a point',
		remove: 'Remove the point'
	};

	let size = $state<CurvePoint[]>([
		{ at: 0, value: 0.5 },
		{ at: 0.25, value: 1.5 },
		{ at: 1, value: 0 }
	]);
	let committed = $state('Nothing committed');
	let selected = $state(0);
	let fade = $state<CurvePoint[]>([
		{ at: 0, value: 1 },
		{ at: 1, value: 0 }
	]);

	/** The points as text: each place in percent and its value. */
	function describe(points: CurvePoint[]): string {
		return points
			.map(({ at, value }) => `${Math.round(at * 100)}% ${value.toFixed(2)}`)
			.join(' · ');
	}
</script>

<div class="grid gap-4">
	<Playground controls={{ disabled: boolean(), atMostFour: boolean() }}>
		{#snippet example(values)}
			<div class="grid w-full max-w-sm gap-2">
				<CurveEditor
					bind:value={size}
					bind:selected
					min={0}
					max={2}
					{labels}
					disabled={values.disabled}
					maxPoints={values.atMostFour ? 4 : Infinity}
					onValueCommit={(points) => (committed = describe(points))}
				/>
				<p class="text-xs text-muted" data-slot="curve-editor-value">{describe(size)}</p>
				<p class="text-xs text-muted" data-slot="curve-editor-committed">{committed}</p>
				<p class="text-xs text-muted" data-slot="curve-editor-selected">
					Selected: {labels.point(selected)}
				</p>
			</div>
		{/snippet}
	</Playground>
	<Card title="A fade" description="A volume from 1 to 0, a straight line of two points.">
		<CurveEditor
			bind:value={fade}
			min={0}
			max={1}
			labels={{ ...labels, curve: 'Volume over the fade' }}
			class="max-w-sm"
		/>
	</Card>
</div>
