<!--
@component
Docs: AngleSlider. A playground over every prop (the variant, the angle, the size, the ring's
thickness, the keyboard step, the written value, the disabled, read-only and invalid states), then
dials and rings of several sizes (a ring too small for its value only announces it), both variants'
states side by side, and presets bound to the angle.
-->
<script lang="ts">
	import { AngleSlider } from '#lib/components/angle-slider/index.js';
	import { Button } from '#lib/components/button/index.js';
	import { ButtonGroup } from '#lib/components/button-group/index.js';
	import { Card } from '#lib/components/card/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, number } from '../playground/controls';

	const degrees = (angle: number) => `${angle}°`;
	const presets = [0, 90, 180, 270];
	const states = [
		{ name: 'Disabled', angle: 120, props: { disabled: true } },
		{ name: 'Read-only', angle: 210, props: { readOnly: true } },
		{ name: 'Invalid', angle: 330, props: { invalid: true } }
	];
	let heading = $state(90);
</script>

<div class="grid gap-4">
	<Playground
		description="thickness draws the ring variant only; step is how far an arrow key turns it."
		controls={{
			variant: choice(['dial', 'ring'] as const),
			value: number(45, { min: 0, max: 359 }),
			size: number(120, { min: 40, max: 240, step: 4 }),
			thickness: number(8, { min: 2, max: 24 }),
			step: number(1, { min: 1, max: 90 }),
			showValue: boolean(true),
			disabled: boolean(),
			readOnly: boolean(),
			invalid: boolean()
		}}
	>
		{#snippet example(values)}
			{@const common = {
				label: 'Rotation',
				valueText: degrees,
				value: values.value,
				size: values.size,
				step: values.step,
				showValue: values.showValue,
				disabled: values.disabled,
				readOnly: values.readOnly,
				invalid: values.invalid
			}}
			{#if values.variant === 'ring'}
				<AngleSlider variant="ring" thickness={values.thickness} {...common} />
			{:else}
				<AngleSlider {...common} />
			{/if}
		{/snippet}
	</Playground>
	<Card title="Dials" description="The diameter, in pixels.">
		<div class="flex flex-wrap items-end justify-center gap-8">
			<AngleSlider label="Small rotation" valueText={degrees} size={80} defaultValue={30} />
			<AngleSlider label="Medium rotation" valueText={degrees} defaultValue={45} />
			<AngleSlider label="Large rotation" valueText={degrees} size={160} defaultValue={300} />
		</div>
	</Card>
	<Card
		title="Rings"
		description="The diameter and the thickness, in pixels; a ring too small for its value only announces it."
	>
		<div class="flex flex-wrap items-center justify-center gap-8">
			<AngleSlider
				variant="ring"
				label="Hue"
				valueText={degrees}
				size={160}
				thickness={10}
				defaultValue={40}
			/>
			<AngleSlider variant="ring" label="Angle" valueText={degrees} defaultValue={250} />
			<AngleSlider
				variant="ring"
				label="Turn"
				valueText={degrees}
				size={64}
				thickness={4}
				showValue={false}
				defaultValue={90}
			/>
			<AngleSlider
				variant="ring"
				label="Tilt"
				valueText={degrees}
				size={56}
				thickness={10}
				defaultValue={135}
			/>
		</div>
	</Card>
	<Card title="States">
		<div class="grid gap-8">
			<div class="flex flex-wrap items-end justify-center gap-8">
				{#each states as state (state.name)}
					<AngleSlider
						label="{state.name} rotation"
						valueText={degrees}
						defaultValue={state.angle}
						{...state.props}
					/>
				{/each}
			</div>
			<div class="flex flex-wrap items-center justify-center gap-8">
				{#each states as state (state.name)}
					<AngleSlider
						variant="ring"
						label="{state.name} hue"
						valueText={degrees}
						defaultValue={state.angle}
						{...state.props}
					/>
				{/each}
			</div>
		</div>
	</Card>
	<Card title="Presets" description="Content under the dial, here buttons bound to the angle.">
		<div class="flex justify-center">
			<AngleSlider label="Heading" valueText={degrees} step={15} bind:value={heading}>
				<ButtonGroup aria-label="Heading presets">
					{#each presets as preset (preset)}
						<Button size="xs" onclick={() => (heading = preset)}>{degrees(preset)}</Button>
					{/each}
				</ButtonGroup>
			</AngleSlider>
		</div>
	</Card>
</div>
