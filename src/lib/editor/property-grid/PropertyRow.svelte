<!--
@component
One field of a `PropertyGrid`, or one element of a list field, and everything under it: a group
named by its label, whose first row is the label and the value's editor (`ValueEditor`), and whose
next rows, indented one step, are a struct's fields, the fields of an enum's chosen variant, a
list's elements or an optional's struct, each a `PropertyRow` of its own. A struct of three checkboxes at
most has them on its row. A field's label carries
its tooltip, when it has something to say (the label itself when the column cuts it short, and the
field's description if it has one), shown under the pointer and while the field holds the keyboard's
focus; an element's row ends with its remove button. A number's label, dragged sideways, scrubs it, as a
vector's letters do. A lone checkbox is at the line's end, and its label has the rest of the line. In
a grid narrower than 27 rem, a vector's three fields go under their label, at the grid's whole width:
beside it, they would be too narrow for "-1234.567" even with nothing else on the line. So do a struct's checkboxes, under 16 rem. The grid's `rowEnd` marks come last on the first row, and can outline the whole
group.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { on } from 'svelte/events';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import MingcuteAddLine from '~icons/mingcute/add-line';
	import MingcuteCloseLine from '~icons/mingcute/close-line';
	import { cn } from '#lib/utils.js';
	import { Checkbox } from '../../components/checkbox/index.js';
	import { IconButton } from '../../components/icon-button/index.js';
	import Tooltip from '../../components/tooltip/Tooltip.svelte';
	import { propertyGridContext } from './context';
	import type { FieldMetadata, PropertyPath, TypeMetadata } from './metadata';
	import PropertyRow from './PropertyRow.svelte';
	import ValueEditor from './ValueEditor.svelte';
	import { isTextCut } from '../cut-text';
	import { ItemKeys } from '../item-keys';
	import { defaultValue, isCustom, variantName } from './values';

	let {
		field,
		type,
		path,
		value,
		label,
		depth,
		element
	}: {
		/** The field shown, or the list field whose element this row is. */
		field: FieldMetadata;
		/** The value's type: the field's, or the list's element type. */
		type: TypeMetadata;
		/** Where the value is. */
		path: PropertyPath;
		/** The value. */
		value: unknown;
		/** The row's label, translated. */
		label: string;
		/** How many levels the row is nested: its label is indented that many steps. */
		depth: number;
		/** For a list's element: the list's name and what removes the element. */
		element?: { list: string; remove: () => void };
	} = $props();

	const grid = propertyGridContext();
	const id = $props.id();
	const labelId = `${id}-label`;
	const descriptionId = `${id}-description`;
	let group: HTMLElement | undefined;

	/** What names the row and its controls: an element's label, which counts it, after its list's name. */
	const name = $derived(element ? `${element.list} ${label}` : label);
	const mixed = $derived(grid.isMixed(path));
	/** An optional that isn't the app's: a checkbox sets or empties it. */
	const optional = $derived(type.kind === 'optional' && !isCustom(type) ? type : undefined);
	const isSet = $derived(!optional || value !== null);
	/** The type under an optional, or the type itself. */
	const shown = $derived(optional ? optional.inner : type);
	const named = $derived(shown.kind === 'named' ? grid.types[shown.name] : undefined);

	/** The rows under this one: a struct's fields, a variant's fields or a list's elements. */
	interface Child {
		key: string;
		field: FieldMetadata;
		type: TypeMetadata;
		path: PropertyPath;
		value: unknown;
		label: string;
		element?: { list: string; remove: () => void };
	}
	/** A list's elements' keys, which follow each element through the grid's adds and removes. */
	const elementKeys = new ItemKeys();

	function addElement(element: unknown) {
		const items = Array.isArray(value) ? value : [];
		elementKeys.insert(items.length, items.length);
		grid.change(path, [...items, element]);
	}

	/**
	 * Removes the element at `index`, whose remove button has the focus, then gives the focus to the
	 * remove button of the element that takes its place, of the last one after the end, or to the add
	 * button when none is left: it would go with the button. An app that applies the change later
	 * gives the focus back itself.
	 */
	async function removeElement(index: number) {
		const items = Array.isArray(value) ? value : [];
		elementKeys.remove(index, items.length);
		grid.change(
			path,
			items.filter((_, other) => other !== index)
		);
		await tick();
		const removeButtons = group?.querySelectorAll<HTMLElement>(
			':scope > [data-slot=property-row] > [data-slot=property-line] [data-slot=property-remove]'
		);
		const next = removeButtons?.length
			? removeButtons[Math.min(index, removeButtons.length - 1)]
			: group?.querySelector<HTMLElement>(
					':scope > [data-slot=property-line] [data-slot=property-add]'
				);
		next?.focus();
	}

	/**
	 * The fields of a struct drawn as checkboxes on the row itself, such as a lock of each axis: three
	 * at most, with nothing to say beyond their labels.
	 */
	const flags = $derived(
		!optional &&
			named?.kind === 'struct' &&
			named.fields.length <= 3 &&
			named.fields.every((flag) => flag.type.kind === 'bool' && !flag.description)
			? named.fields
			: []
	);

	const children = $derived.by((): Child[] => {
		// A mixed value's rows would show one object's: only a struct's fields, each mixed or not
		// on its own, are shown.
		if (!isSet || (mixed && (optional || named?.kind !== 'struct'))) return [];
		const record = (value ?? {}) as Record<string, unknown>;
		const fieldRows = (fields: readonly FieldMetadata[]): Child[] =>
			fields.map((child) => ({
				key: child.name,
				field: child,
				type: child.type,
				path: [...path, child.name],
				value: record[child.name],
				label: grid.translate(child.label)
			}));
		if (flags.length > 0) return [];
		if (named?.kind === 'struct') return fieldRows(named.fields);
		if (named?.kind === 'enum') {
			const variant = named.variants.find((v) => v.name === variantName(value));
			return variant ? fieldRows(variant.fields) : [];
		}
		if (shown.kind === 'list') {
			const items = Array.isArray(value) ? value : [];
			return items.map((item, index) => {
				const elementLabel = grid.labels.element(index);
				return {
					key: elementKeys.at(index, items.length),
					field,
					type: shown.element,
					path: [...path, index],
					value: item,
					label: elementLabel,
					element: { list: name, remove: () => removeElement(index) }
				};
			});
		}
		return [];
	});

	/** Where a value with a control for each axis, or flag, side by side goes under its label. */
	const wideClass = $derived.by(() => {
		if (shown.kind === 'vec3' || shown.kind === 'quat') {
			return '@max-[27rem]/property-grid:*:col-span-2';
		}
		return flags.length > 0 && '@max-[16rem]/property-grid:*:col-span-2';
	});
	/** Whether the value is a checkbox and nothing else. */
	const isCheckbox = $derived(type.kind === 'bool');
	/** Whether the value is edited on the row itself (a struct and a list have rows instead). */
	const onRow = $derived(isSet && !(named?.kind === 'struct') && shown.kind !== 'list');
	let valueEditor = $state<ValueEditor>();
	/** Whether the label scrubs the row's number. The keyboard has the field, which the label names. */
	const isScrubber = $derived(
		(shown.kind === 'count' || shown.kind === 'float') &&
			onRow &&
			!(optional && mixed) &&
			!grid.disabled
	);
	const scrubberProps = $derived(
		isScrubber && {
			onmousedown: (event: MouseEvent & { currentTarget: EventTarget & HTMLElement }) =>
				valueEditor?.startScrub(event)
		}
	);
	/** The padding, taken back by the margin, makes the label easier to press. */
	const scrubberClass = $derived(isScrubber && '-my-1 cursor-ew-resize py-1');
	/** An optional's new value, when its checkbox sets it; `null` when none can be made. */
	const optionalDefault = $derived(
		optional ? defaultValue(optional.inner, grid.types, field) : null
	);
	const listElement = $derived(
		shown.kind === 'list' ? defaultValue(shown.element, grid.types, field) : null
	);
	/** Whether `labels.mixed` is written beside the label: for editors with no placeholder. */
	const markMixed = $derived(
		mixed &&
			(shown.kind === 'color' || shown.kind === 'list' || (named?.kind === 'struct' && !optional))
	);

	// The tooltip shows under the pointer (Ark's), and while the row holds the keyboard's focus.
	let pointerOpen = $state(false);
	let keyboardOpen = $state(false);
	/**
	 * Whether the column cuts the label short, measured as the pointer comes over it and each time the
	 * tooltip opens, and kept while it closes, so its text doesn't change as it fades out.
	 */
	let isLabelCut = $state(false);
	/** Whether the tooltip has something to say. */
	const hasTooltip = $derived(isLabelCut || !!field.description);

	const environment = useEnvironmentContext();

	function measureLabel() {
		const labelText = group?.querySelector('[data-slot=property-label]');
		isLabelCut = !!labelText && isTextCut(labelText);
	}

	function pointerOpenChange(details: { open: boolean }) {
		if (details.open) measureLabel();
		pointerOpen = details.open;
	}

	/**
	 * Opens the tooltip while the row's line holds the keyboard's focus. A press focuses too (a text
	 * field then matches `:focus-visible`), a number's name once the pointer may be released already,
	 * so a focus opens nothing from a press on the line until a key is pressed (one held since before,
	 * such as the Shift of a drag, repeats).
	 */
	function keyboardFocus(line: HTMLElement) {
		let isPointed = false;
		const press = () => (isPointed = true);
		const pressKey = (event: KeyboardEvent) => {
			if (!event.repeat) isPointed = false;
		};
		const focusIn = (event: FocusEvent) => {
			if (!isPointed && event.target instanceof Element && event.target.matches(':focus-visible')) {
				measureLabel();
				keyboardOpen = true;
			}
		};
		const focusOut = (event: FocusEvent) => {
			if (!(event.relatedTarget instanceof Node && line.contains(event.relatedTarget))) {
				keyboardOpen = false;
			}
		};
		// Svelte's `on`, not `addEventListener`: the browser sends `focusout` from the middle of
		// Svelte's update when that update removes the focused row, where a plain listener can't set
		// state.
		const stopListening = [
			on(line, 'pointerdown', press),
			on(environment().getWindow(), 'keydown', pressKey, { capture: true }),
			on(line, 'focusin', focusIn),
			on(line, 'focusout', focusOut)
		];
		return () => {
			for (const stop of stopListening) stop();
		};
	}
</script>

{#snippet tooltipText()}
	{#if isLabelCut}
		<span class="block font-semibold">{label}</span>
	{/if}
	{#if field.description}
		<span class="block">{grid.translate(field.description)}</span>
	{/if}
{/snippet}

<div
	bind:this={group}
	role="group"
	aria-label={element ? name : undefined}
	aria-labelledby={element ? undefined : labelId}
	aria-describedby={element || !field.description ? undefined : descriptionId}
	data-slot="property-row"
	data-path={path.join('.')}
	class="relative col-span-2 grid grid-cols-subgrid gap-y-1 touch:gap-y-0"
>
	<div
		class={cn(
			'col-span-2 min-h-control-sm items-center gap-x-2',
			isCheckbox ? 'flex justify-between' : 'grid grid-cols-subgrid',
			wideClass
		)}
		data-slot="property-line"
		{@attach keyboardFocus}
	>
		<div class="flex min-w-0 items-center gap-1 text-muted" style:padding-left="{depth * 0.75}rem">
			{#if element}
				<span
					{...scrubberProps}
					id={labelId}
					class={cn('min-w-0 truncate tabular-nums', scrubberClass)}
				>
					{label}
				</span>
			{:else}
				<Tooltip
					content={tooltipText}
					triggerId={labelId}
					disabled={!hasTooltip}
					open={hasTooltip && (pointerOpen || keyboardOpen)}
					onOpenChange={pointerOpenChange}
					positioning={{ placement: 'top-start' }}
				>
					{#snippet trigger(props)}
						<span
							{...props}
							{...scrubberProps}
							id={labelId}
							onpointerover={measureLabel}
							class={cn('min-w-0 truncate', scrubberClass)}
							data-slot="property-label"
						>
							{label}
						</span>
					{/snippet}
				</Tooltip>
				{#if field.description}
					<span class="sr-only" id={descriptionId}>{grid.translate(field.description)}</span>
				{/if}
			{/if}
			{#if markMixed}
				<span class="shrink-0 text-faint" data-slot="property-mixed">{grid.labels.mixed}</span>
			{/if}
		</div>
		<div
			class={[
				'flex items-center gap-1.5',
				isCheckbox ? 'shrink-0 [&_[data-slot=checkbox]]:justify-end' : 'min-w-0'
			]}
		>
			{#if optional}
				<Checkbox
					size="sm"
					aria-label={grid.labels.set(name)}
					checked={mixed ? 'indeterminate' : value !== null}
					disabled={grid.disabled || (value === null && !optionalDefault)}
					onCheckedChange={(details) => {
						if (details.checked !== true) grid.change(path, null);
						else if (optionalDefault) grid.change(path, optionalDefault.value);
					}}
				/>
			{/if}
			{#if onRow && !(optional && mixed)}
				<div class="min-w-0 flex-1">
					<ValueEditor bind:this={valueEditor} {field} type={shown} {path} {value} label={name} />
				</div>
			{:else if flags.length > 0}
				<!-- Each a third of the line, as a vector's fields, or as wide as its label, which stays closer
				     to its own checkbox than to the next. -->
				<div class="flex min-w-0 flex-1 flex-wrap items-center gap-1">
					{#each flags as flag (flag.name)}
						{@const flagPath = [...path, flag.name]}
						<!-- The containing block of the outline a mark may draw. -->
						<span
							class="relative flex min-w-[calc((100%-0.5rem)/3)] items-center gap-1 not-last:pr-2"
							data-path={flagPath.join('.')}
						>
							<Checkbox
								size="sm"
								label={grid.translate(flag.label)}
								checked={grid.isMixed(flagPath)
									? 'indeterminate'
									: (value as Record<string, unknown> | undefined)?.[flag.name] === true}
								disabled={grid.disabled}
								onCheckedChange={(details) => grid.change(flagPath, details.checked === true)}
							/>
							{@render grid.rowEnd?.(flagPath)}
						</span>
					{/each}
				</div>
			{:else}
				<div class="flex-1"></div>
			{/if}
			{#if shown.kind === 'list' && isSet && !mixed && listElement && !grid.disabled}
				<IconButton
					label={grid.labels.add(name)}
					size="xs"
					side="left"
					class="touch:size-touch-target"
					data-slot="property-add"
					onclick={() => addElement(listElement.value)}
				>
					<MingcuteAddLine aria-hidden="true" />
				</IconButton>
			{/if}
			{#if element && !grid.disabled}
				<IconButton
					label={grid.labels.remove(element.list, label)}
					size="xs"
					side="left"
					class="touch:size-touch-target"
					data-slot="property-remove"
					onclick={element.remove}
				>
					<MingcuteCloseLine aria-hidden="true" />
				</IconButton>
			{/if}
			{#if grid.rowEnd}
				<!-- Its z-index draws an outline over the nested rows, which come after it. It isn't
				     positioned, so the row stays the outline's containing block. -->
				<span
					class="z-1 flex shrink-0 items-center gap-1 empty:hidden"
					data-slot="property-row-end"
				>
					{@render grid.rowEnd(path)}
				</span>
			{/if}
		</div>
	</div>
	{#each children as child (child.key)}
		<PropertyRow
			field={child.field}
			type={child.type}
			path={child.path}
			value={child.value}
			label={child.label}
			depth={depth + 1}
			element={child.element}
		/>
	{/each}
</div>
