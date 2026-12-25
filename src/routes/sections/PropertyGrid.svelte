<!--
@component
Docs: PropertyGrid. A scrolling panel with the grid of each component of the example schema
(`property-schema.ts`), under the component's name, with every type the grid edits: vectors and
a rotation, a checkbox, a colour, numbers with units and ranges, an optional number and an
optional struct, an enum of names and one whose variants hold fields, layers, a count, a label,
a list of labels and an editor-only text, and the app's own kinds (a prefab, a mesh) drawn by a
`custom` editor, a native select here. The playground disables the grid, marks a few values mixed (as with several objects
selected), drops the custom editor and, with rowMarks, ends two of the body's rows with a mark (its
mass with a lock, its shape, outlined, with an avatar) and, with writesLate, applies each change a
frame after it is reported, as an app that keeps its values elsewhere does. Each change is applied
to the example's values and written under the panel, each value a drag passes through too.
-->
<script lang="ts">
	import { Avatar } from '#lib/components/avatar/index.js';
	import { NativeSelect } from '#lib/components/native-select/index.js';
	import { ScrollArea } from '#lib/components/scroll-area/index.js';
	import { Tooltip } from '#lib/components/tooltip/index.js';
	import {
		PropertyGrid,
		type CustomEditor,
		type PropertyGridLabels,
		type PropertyPath
	} from '#lib/editor/property-grid/index.js';
	import MingcuteLockLine from '~icons/mingcute/lock-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean } from '../playground/controls';
	import { components, types, values as exampleValues } from '../property-schema';

	const units: Record<string, string> = { metres: 'm', lumens: 'lm', kilograms: 'kg' };

	const labels: PropertyGridLabels = {
		mixed: 'Mixed',
		scriptWritable: 'Scripts can change it.',
		scriptReadOnly: 'Scripts can only read it.',
		editorOnly: 'Editor only: left out of the published game.',
		unit: (unit) => units[unit] ?? unit,
		axes: { x: 'X', y: 'Y', z: 'Z' },
		layer: (layer) => `Layer ${layer}`,
		set: (label) => `Use ${label}`,
		add: (label) => `Add to ${label}`,
		element: (index) => `${index + 1}`,
		remove: (list, element) => `Remove ${element} from ${list}`,
		color: {
			trigger: 'Choose a colour',
			area: 'Saturation and brightness',
			areaRoleDescription: '2D slider',
			areaValue: (saturation, brightness) => `Saturation ${saturation}, brightness ${brightness}`,
			hue: 'Hue',
			hueValue: (hue) => `${hue} degrees`,
			alpha: 'Opacity',
			alphaValue: (alpha) => `${Math.round(alpha * 100)}%`,
			hex: 'Hex',
			swatch: (color) => `Use ${color}`,
			formats: 'Colour values',
			format: (format) => format,
			copy: (value, copied) => (copied ? 'Copied' : `Copy ${value}`)
		}
	};

	/** The example's own choices for its kinds: prefabs and meshes, by id. */
	const choices: Record<string, { id: string; name: string }[]> = {
		prefab: [
			{ id: 'coin', name: 'Coin' },
			{ id: 'gem', name: 'Gem' }
		],
		mesh: [
			{ id: 'rock', name: 'Rock' },
			{ id: 'crate', name: 'Crate' }
		]
	};

	/** The paths shown as mixed while the playground's `mixed` is on. */
	const mixedPaths = new Set(['position.y', 'rotation', 'enabled', 'intensity', 'motion', 'name']);

	let values = $state(structuredClone(exampleValues) as Record<string, Record<string, unknown>>);
	let lastChange = $state('No change yet');
	/** Whether `lastChange` is a drag's, not let go yet. */
	let isChanging = $state(false);

	/** `target` with the value at `path` replaced by `next`, copied along the path. */
	function setAt(target: unknown, path: PropertyPath, next: unknown): unknown {
		if (path.length === 0) return next;
		const [head, ...rest] = path;
		if (Array.isArray(target)) {
			return target.map((item, index) => (index === head ? setAt(item, rest, next) : item));
		}
		const record = target as Record<string, unknown>;
		return { ...record, [head]: setAt(record[head], rest, next) };
	}

	function change(
		component: string,
		path: PropertyPath,
		next: unknown,
		{ isDragging, isLate }: { isDragging: boolean; isLate: boolean }
	) {
		isChanging = isDragging;
		const write = () =>
			(values[component] = setAt(values[component], path, next) as Record<string, unknown>);
		if (isLate) requestAnimationFrame(write);
		else write();
		lastChange = `${component}.${path.join('.')} = ${JSON.stringify(next)}`;
	}
</script>

<!-- A drag let go on the value it started from commits nothing: its preview ends here. -->
<svelte:window onpointerup={() => (isChanging = false)} />

{#snippet choose(editor: CustomEditor)}
	{@const kind =
		editor.type.kind === 'optional' && editor.type.inner.kind === 'document'
			? editor.type.inner.document
			: editor.type.kind === 'asset'
				? editor.type.asset
				: ''}
	<NativeSelect
		size="sm"
		class="text-xs"
		aria-label={editor.label}
		disabled={editor.disabled}
		value={typeof editor.value === 'string' ? editor.value : ''}
		onchange={(event: Event & { currentTarget: HTMLSelectElement }) =>
			editor.change(event.currentTarget.value === '' ? null : event.currentTarget.value)}
	>
		<option value="">None</option>
		{#each choices[kind] ?? [] as choice (choice.id)}
			<option value={choice.id}>{choice.name}</option>
		{/each}
	</NativeSelect>
{/snippet}

{#snippet rowMarks(path: PropertyPath)}
	{@const name = path.join('.')}
	{#if name === 'shape'}
		<span
			class="pointer-events-none absolute -inset-0.5 rounded-md ring-1 ring-avatar-2 ring-inset"
			aria-hidden="true"
			data-slot="row-outline"
		></span>
		<Tooltip content="Ada Lovelace">
			{#snippet trigger(props)}
				<span {...props} class="flex">
					<Avatar size="xs" alt="Ada Lovelace" fallback="AL" tone={2} />
				</span>
			{/snippet}
		</Tooltip>
	{:else if name === 'mass'}
		<MingcuteLockLine class="size-4 text-muted" role="img" aria-label="Locked" />
	{/if}
{/snippet}

<div class="grid gap-4">
	<Playground
		controls={{
			disabled: boolean(),
			mixed: boolean(),
			custom: boolean(true),
			rowMarks: boolean(),
			writesLate: boolean()
		}}
		description="A grid per component. Each change is applied to the values and written under the panel, while a number's name, a letter or a colour is dragged too."
	>
		{#snippet example(controls)}
			<div class="grid w-full max-w-md gap-2">
				<div class="h-112 overflow-hidden rounded-xl border border-border">
					<ScrollArea class="size-full" label="Components">
						<div class="grid divide-y divide-border">
							{#each components as component (component.name)}
								<section class="grid gap-1.5 p-3">
									<h4 class="text-sm font-semibold">{component.name}</h4>
									<PropertyGrid
										fields={component.fields}
										{types}
										value={values[component.name]}
										{labels}
										disabled={controls.disabled}
										mixed={(path) => controls.mixed && mixedPaths.has(path.join('.'))}
										custom={controls.custom ? choose : undefined}
										rowEnd={controls.rowMarks ? rowMarks : undefined}
										onValueChange={(path, next) =>
											change(component.name, path, next, {
												isDragging: true,
												isLate: controls.writesLate
											})}
										onValueChangeEnd={(path, next) =>
											change(component.name, path, next, {
												isDragging: false,
												isLate: controls.writesLate
											})}
									/>
								</section>
							{/each}
						</div>
					</ScrollArea>
				</div>
				<p
					class="truncate font-mono text-xs text-muted select-text"
					data-slot="property-grid-change"
					data-changing={isChanging ? '' : undefined}
				>
					{isChanging ? 'Changing ' : ''}{lastChange}
				</p>
			</div>
		{/snippet}
	</Playground>
</div>
