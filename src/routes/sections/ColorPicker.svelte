<!--
@component
Docs: ColorPicker. A playground over every prop (the formats written under the controls, each with
its copy button, the preset swatches, or none), and every variant side by side: all formats with
presets, hex and RGBA only, two presets, no formats and no presets, no opacity, and a disabled
picker; then every size.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { ColorPicker, parseColor, type ColorFormat } from '#lib/components/color-picker/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, number, text } from '../playground/controls';

	const labels = {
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
		format: (format: ColorFormat) =>
			({ hexa: 'Hex', rgba: 'RGBA', hsla: 'HSLA', hsba: 'HSBA' })[format],
		copy: (value: string, copied: boolean) => (copied ? 'Copied' : `Copy ${value}`)
	};

	// A colour picker's values are content (a material's colour), not interface colours.
	const presets = [
		'#ef4444',
		'#f97316',
		'#eab308',
		'#22c55e',
		'#3b82f6',
		'#8b5cf6',
		'#ffffff',
		'#000000',
		'#14b8a6',
		'#ec4899'
	];

	const formatSets: Record<string, ColorFormat[]> = {
		'hex, rgba, hsla': ['hexa', 'rgba', 'hsla'],
		'hex, rgba': ['hexa', 'rgba'],
		'all four': ['hexa', 'rgba', 'hsla', 'hsba'],
		none: []
	};

	let committed = $state('nothing');
</script>

<div class="grid gap-4">
	<Playground
		description="Open the picker: the formats are under the sliders, the presets under them."
		controls={{
			label: text('Material colour'),
			hideLabel: boolean(),
			formats: choice(['hex, rgba, hsla', 'hex, rgba', 'all four', 'none']),
			presets: number(8, { min: 0, max: 10 }),
			opacity: boolean(true),
			size: choice(['sm', 'md', 'lg'], 'md'),
			disabled: boolean(),
			readOnly: boolean()
		}}
	>
		{#snippet example(values)}
			<div class="grid w-60 gap-2">
				<ColorPicker
					label={values.label}
					hideLabel={values.hideLabel}
					size={values.size}
					{labels}
					defaultValue={parseColor('#737efa')}
					formats={formatSets[values.formats]}
					swatches={presets.slice(0, values.presets)}
					opacity={values.opacity}
					disabled={values.disabled}
					readOnly={values.readOnly}
					onValueChangeEnd={(details) => (committed = details.value.toString('hexa'))}
				/>
				<p class="text-xs text-muted">Committed: {committed}</p>
			</div>
		{/snippet}
	</Playground>
	<Card title="Variants">
		<div class="grid gap-6 sm:grid-cols-3">
			<ColorPicker
				label="All formats and presets"
				{labels}
				defaultValue={parseColor('#22c55e80')}
				formats={formatSets['all four']}
				swatches={presets.slice(0, 8)}
			/>
			<ColorPicker
				label="Hex and RGBA, no presets"
				{labels}
				defaultValue={parseColor('#f97316')}
				formats={formatSets['hex, rgba']}
			/>
			<ColorPicker
				label="No formats, no presets"
				{labels}
				defaultValue={parseColor('#3b82f6')}
				formats={[]}
			/>
			<ColorPicker
				label="Two presets"
				{labels}
				defaultValue={parseColor('#ffffff')}
				formats={formatSets['hex, rgba']}
				swatches={presets.slice(6, 8)}
			/>
			<ColorPicker
				label="No opacity"
				{labels}
				defaultValue={parseColor('#14b8a6')}
				opacity={false}
			/>
			<ColorPicker label="Disabled" {labels} defaultValue={parseColor('#8b5cf6')} disabled />
		</div>
	</Card>
	<Card title="Sizes">
		<div class="grid items-end gap-6 sm:grid-cols-3">
			{#each ['sm', 'md', 'lg'] as const as size (size)}
				<ColorPicker
					label={size}
					{size}
					{labels}
					defaultValue={parseColor('#22c55e')}
					formats={[]}
				/>
			{/each}
		</div>
	</Card>
</div>
