<!--
@component
Docs: Vector3Input. A playground over its states (disabled, read-only, a mixed Y axis) whose
value, and the last committed change, are written under it; then a vector bounded from 0 to 10 in
steps of 0.5, and three vectors in a narrow inspector column.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { Vector3Input, type Axis, type Vector3 } from '#lib/editor/vector3-input/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean } from '../playground/controls';

	const labels = { x: 'X', y: 'Y', z: 'Z' };

	let position = $state<Vector3>({ x: 12.5, y: 0, z: -3.25 });
	let committed = $state<{ value: Vector3; axis: Axis } | null>(null);
	let scale = $state<Vector3>({ x: 1, y: 2.5, z: 10 });

	const rows: { name: string; value: Vector3 }[] = [
		{ name: 'Position', value: { x: 1520.75, y: 12, z: -48.125 } },
		{ name: 'Rotation', value: { x: 0, y: 90, z: 0 } },
		{ name: 'Scale', value: { x: 1, y: 1, z: 1 } }
	];
</script>

<div class="grid gap-4">
	<Playground controls={{ disabled: boolean(), readOnly: boolean(), mixed: boolean() }}>
		{#snippet example(values)}
			<div class="grid w-full max-w-80 gap-2">
				<Vector3Input
					bind:value={position}
					{labels}
					label="Position"
					disabled={values.disabled}
					readOnly={values.readOnly}
					mixed={{ y: values.mixed }}
					mixedText="Mixed"
					onValueCommit={(value, axis) => (committed = { value, axis })}
				/>
				<p class="text-xs text-muted" data-slot="vector3-input-value">
					{position.x}, {position.y}, {position.z}
				</p>
				<p class="text-xs text-muted" data-slot="vector3-input-committed">
					{committed
						? `Committed ${committed.axis}: ${committed.value[committed.axis]}`
						: 'Nothing committed'}
				</p>
			</div>
		{/snippet}
	</Playground>
	<Card
		title="Bounds and step"
		description="From 0 to 10 in steps of 0.5: the arrows step by 0.5, and a value out of the bounds is brought back once committed."
	>
		<Vector3Input bind:value={scale} {labels} label="Scale" min={0} max={10} step={0.5} />
	</Card>
	<Card
		title="In an inspector"
		description="Three vectors in a narrow column, each with its label."
	>
		<div class="grid w-72 grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-xs">
			{#each rows as row (row.name)}
				<span class="text-muted">{row.name}</span>
				<Vector3Input value={row.value} {labels} label={row.name} />
			{/each}
		</div>
	</Card>
</div>
