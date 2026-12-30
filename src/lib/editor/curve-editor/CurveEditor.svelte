<!--
@component
Edits a curve: a value over a line from 0 to 1 (a particle's size over its life, a sound's volume
over a fade), set by points (`CurvePoint`: where it is, from 0 to 1, and its value there), linear
between them and flat beyond the end points. The curve is drawn on a plot whose height spans `min`
to `max`, over a grid of quarters, its area filled; each point is a handle on it.

A handle is dragged anywhere on the plot, or moved with the keyboard: the left and right arrows move
it along the line by 1 % (10 % with Shift), as do Page Up and Page Down by 10 %, Home and End as far
as its neighbours let it, and the up and down arrows by a hundredth of the range (a tenth with
Shift). A point never passes its neighbours, so the points stay in order, at least 1 % apart, and its value stays inside
the range. Delete on a handle removes its point, and a double click on the plot adds one there (the
first point of an empty curve goes halfway up the range). The point last pressed or focused is the
selected one, filled in the primary colour: under the plot, its place (in percent) and its value are
typed in, and two buttons add a point (in the middle of the widest gap, on the curve) and remove the
selected one.

`value` binds the points, in order; `onValueChange` reports every change as it happens (a drag), and
`onValueCommit` each finished one (a drag ended, an arrow press, a point added or removed, a field
typed in), for an edit that goes into a history; a press or a key that moves nothing commits nothing.
`selected` binds the index of the selected point, which an app that makes the editor anew gives back.
Disabled, nothing changes the curve. `minPoints` (1) and `maxPoints` bound how many points there
are. Each handle is a 2D slider, named by `labels.point`, announced by `labels.pointValue` with
`labels.pointRoleDescription` as its role. The plot is a canvas, drawn in the theme's tokens and
drawn again when the theme changes. Under the touch density, each handle and button is a 48 px
target.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import MingcuteAddLine from '~icons/mingcute/add-line';
	import MingcuteDelete2Line from '~icons/mingcute/delete-2-line';
	import { pixelRatioOf, windowOf } from '#lib/own-window.js';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { theme } from '#lib/theme.svelte.js';
	import { IconButton } from '../../components/icon-button/index.js';
	import NumberField from '../number-field/NumberField.svelte';
	import { ItemKeys } from '../item-keys';
	import { newStopPlace } from '../stops';
	import { movePoint, valueAt, type CurvePoint } from './curve';

	let {
		class: className = '',
		value = $bindable([]),
		selected = $bindable(0),
		min,
		max,
		labels,
		formatOptions = { maximumFractionDigits: 3, useGrouping: false },
		minPoints = 1,
		maxPoints = Infinity,
		disabled = false,
		onValueChange,
		onValueCommit
	}: {
		/** Classes merged onto the editor. */
		class?: string;
		/** The points, in order along the line (bindable). */
		value?: CurvePoint[];
		/** The index of the selected point; one outside the points selects the nearest (bindable). */
		selected?: number;
		/** The lowest value, at the plot's bottom. */
		min: number;
		/** The highest value, at the plot's top. */
		max: number;
		/** The editor's texts, translated. */
		labels: {
			/** The curve's name, such as "Size over life". */
			curve: string;
			/** A handle's name, from its index (from 0), such as `Point ${index + 1}`. */
			point: (index: number) => string;
			/**
			 * A handle's announced value, from its place (0 to 1) and value, such as
			 * `${Math.round(at * 100)}%, ${value}`.
			 */
			pointValue: (at: number, value: number) => string;
			/** The role a handle is announced as, such as "2D slider". */
			pointRoleDescription: string;
			/** The selected point's place field, such as "Position". */
			at: string;
			/** The selected point's value field, such as "Value". */
			value: string;
			/** The add button's name and tooltip, such as "Add a point". */
			add: string;
			/** The remove button's name and tooltip, such as "Remove the point". */
			remove: string;
		};
		/** How a value is written, as `Intl.NumberFormat`'s options. */
		formatOptions?: Intl.NumberFormatOptions;
		/** The fewest points: removing one is refused at this count. */
		minPoints?: number;
		/** The most points: adding one is refused at this count. */
		maxPoints?: number;
		/** Shows the curve without letting it change. */
		disabled?: boolean;
		/** Called with the points on every change, after `value` is updated. */
		onValueChange?: (value: CurvePoint[]) => void;
		/** Called with the points once a change is finished. */
		onValueCommit?: (value: CurvePoint[]) => void;
	} = $props();

	/** A step along the line, and the points' least distance: 1 %. */
	const gap = 0.01;
	const valueStep = $derived((max - min) / 100);
	const bounds = $derived({ min, max, gap });

	let editor: HTMLElement | undefined;
	const selectedIndex = $derived(Math.max(0, Math.min(selected, value.length - 1)));
	const selectedPoint = $derived(value[selectedIndex]);
	/** What the fields show, which they read once more as the last point's removal removes them. */
	const shownPoint = $derived(selectedPoint ?? { at: 0, value: min });
	const place = $derived(value.length < maxPoints ? newStopPlace(value, gap) : null);

	function update(next: CurvePoint[]) {
		value = next;
		onValueChange?.(next);
	}

	function commit(next: CurvePoint[] = value) {
		value = next;
		onValueCommit?.(next);
	}

	const keys = new ItemKeys();

	/** The point at `index` moved to `point`, within its bounds. */
	function moved(index: number, point: CurvePoint): CurvePoint[] {
		return movePoint(value, index, point, bounds);
	}

	/**
	 * A point inserted at `at`, on the curve (halfway up the range on an empty one), selected;
	 * nothing within 1 % of another point.
	 */
	function insert(at: number, pointValue?: number) {
		if (disabled || value.length >= maxPoints) return;
		if (value.some((point) => Math.abs(point.at - at) < gap)) return;
		const onCurve = pointValue ?? (value.length > 0 ? valueAt(value, at) : (min + max) / 2);
		const index = value.filter((point) => point.at < at).length;
		selected = index;
		keys.insert(index, value.length);
		commit(value.toSpliced(index, 0, { at, value: Math.min(Math.max(onCurve, min), max) }));
	}

	function remove(index: number) {
		if (disabled || value.length <= minPoints) return;
		// The one that takes its place, or the last.
		selected = Math.max(0, Math.min(index, value.length - 2));
		keys.remove(index, value.length);
		commit(value.toSpliced(index, 1));
	}

	/**
	 * Removes the point whose handle has the focus, then gives the focus to the handle of the point
	 * now selected (the add button when none is left): it would go with the handle.
	 */
	async function removeFocused(index: number) {
		remove(index);
		await tick();
		editor
			?.querySelector<HTMLElement>(
				value.length > 0
					? '[data-slot=curve-editor-point][data-selected]'
					: '[data-slot=curve-editor-add]'
			)
			?.focus();
	}

	/** The share of the line and the value under a pointer, in the plot `area`. */
	function pointAt(area: HTMLElement, event: PointerEvent | MouseEvent): CurvePoint {
		const box = area.getBoundingClientRect();
		const at = Math.round(((event.clientX - box.left) / box.width) * 100) / 100;
		const share = 1 - (event.clientY - box.top) / box.height;
		return { at, value: min + share * (max - min) };
	}

	/** The plot's inner area, where pointers are read: set while it is mounted. */
	let area: HTMLElement | undefined;
	/** The point being dragged, and where it was when the drag started, while it is. */
	let dragging = $state<{ index: number; from: CurvePoint } | null>(null);

	function startDrag(event: PointerEvent, index: number) {
		if (disabled || event.button !== 0) return;
		selected = index;
		dragging = { index, from: value[index] };
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function drag(event: PointerEvent, index: number) {
		if (dragging?.index !== index || !area) return;
		update(moved(index, pointAt(area, event)));
	}

	/** Ends a drag, committing the point's move; a press that moved nothing commits nothing. */
	function endDrag(index: number) {
		if (dragging?.index !== index) return;
		const { from } = dragging;
		dragging = null;
		const point = value[index];
		if (point.at !== from.at || point.value !== from.value) commit();
	}

	/** Keeps the plot's inner area, where a double click, not on a handle, adds a point. */
	function plotArea(element: HTMLElement) {
		area = element;
		const add = (event: MouseEvent) => {
			if (disabled || event.target !== element) return;
			const point = pointAt(element, event);
			insert(point.at, point.value);
		};
		element.addEventListener('dblclick', add);
		return () => {
			element.removeEventListener('dblclick', add);
			area = undefined;
		};
	}

	function handleKeydown(event: KeyboardEvent, index: number) {
		if (disabled) return;
		const point = value[index];
		const times = event.shiftKey ? 10 : 1;
		const moves: Record<string, CurvePoint> = {
			ArrowLeft: { at: point.at - gap * times, value: point.value },
			ArrowRight: { at: point.at + gap * times, value: point.value },
			ArrowDown: { at: point.at, value: point.value - valueStep * times },
			ArrowUp: { at: point.at, value: point.value + valueStep * times },
			PageDown: { at: point.at - gap * 10, value: point.value },
			PageUp: { at: point.at + gap * 10, value: point.value },
			Home: { at: 0, value: point.value },
			End: { at: 1, value: point.value }
		};
		if (event.key === 'Delete' || event.key === 'Backspace') {
			event.preventDefault();
			removeFocused(index);
			return;
		}
		const target = moves[event.key];
		if (!target) return;
		event.preventDefault();
		const next = moved(index, target);
		if (next[index].at !== point.at || next[index].value !== point.value) commit(next);
	}

	/**
	 * Draws the grid, the area under the curve and the curve on the canvas, in the theme's tokens,
	 * at the pixel ratio of its window; again when the points, the range, the theme or the canvas's
	 * size change.
	 */
	function drawCurve(canvas: HTMLCanvasElement) {
		const context = canvas.getContext('2d');
		if (!context) return;
		// Read here, so a change of any of them draws the curve again.
		const points = value;
		const [low, high] = [min, max];
		void theme.resolved;
		const draw = () => {
			const ratio = pixelRatioOf(canvas);
			const [width, height] = [canvas.clientWidth * ratio, canvas.clientHeight * ratio];
			canvas.width = width;
			canvas.height = height;
			const style = getComputedStyle(canvas);
			const token = (name: string) => style.getPropertyValue(name);
			const x = (at: number) => at * width;
			const y = (point: number) => height - ((point - low) / (high - low)) * height;
			context.clearRect(0, 0, width, height);
			context.strokeStyle = token('--border');
			context.lineWidth = ratio;
			context.beginPath();
			for (const quarter of [0.25, 0.5, 0.75]) {
				context.moveTo(Math.round(x(quarter)) + 0.5, 0);
				context.lineTo(Math.round(x(quarter)) + 0.5, height);
				context.moveTo(0, Math.round(height * quarter) + 0.5);
				context.lineTo(width, Math.round(height * quarter) + 0.5);
			}
			context.stroke();
			if (points.length === 0) return;
			const line = [
				{ at: 0, value: points[0].value },
				...points,
				{ at: 1, value: points[points.length - 1].value }
			];
			context.beginPath();
			context.moveTo(0, height);
			for (const point of line) context.lineTo(x(point.at), y(point.value));
			context.lineTo(width, height);
			context.closePath();
			context.fillStyle = token('--primary-subtle');
			context.fill();
			context.beginPath();
			for (const [index, point] of line.entries()) {
				if (index === 0) context.moveTo(x(point.at), y(point.value));
				else context.lineTo(x(point.at), y(point.value));
			}
			context.strokeStyle = token('--primary');
			context.lineWidth = 2 * ratio;
			context.stroke();
		};
		draw();
		const observer = new (windowOf(canvas).ResizeObserver)(draw);
		observer.observe(canvas);
		return () => observer.disconnect();
	}
</script>

<div
	bind:this={editor}
	role="group"
	aria-label={labels.curve}
	data-slot="curve-editor"
	class={cn('grid min-w-0 gap-2', className)}
>
	<!-- Only the plot is dimmed here: the fields and the buttons dim themselves. -->
	<div
		class={cn('relative h-32 rounded-md border border-border bg-sunken', disabled && 'opacity-50')}
		data-slot="curve-editor-plot"
	>
		<!-- The plot's inner area, inset so the handles at its edges, and under the touch density
		     their hit areas, stay inside the frame. -->
		<div class="absolute inset-2 touch:inset-6" {@attach plotArea}>
			<canvas
				class="pointer-events-none absolute inset-0 size-full"
				aria-hidden="true"
				{@attach drawCurve}
			></canvas>
			{#each value as point, index (keys.at(index, value.length))}
				<button
					type="button"
					role="slider"
					aria-label={labels.point(index)}
					aria-roledescription={labels.pointRoleDescription}
					aria-valuemin={min}
					aria-valuemax={max}
					aria-valuenow={point.value}
					aria-valuetext={labels.pointValue(point.at, point.value)}
					aria-disabled={disabled || undefined}
					data-slot="curve-editor-point"
					data-selected={index === selectedIndex ? '' : undefined}
					class={cn(
						'hit-area absolute size-3 -translate-1/2 cursor-grab touch-none rounded-full border-2 border-primary-strong active:cursor-grabbing',
						index === selectedIndex ? 'bg-primary' : 'bg-paper',
						disabled && 'pointer-events-none',
						focusRing.control
					)}
					style:left="{point.at * 100}%"
					style:top="{(1 - (point.value - min) / (max - min)) * 100}%"
					onfocus={() => (selected = index)}
					onpointerdown={(event) => startDrag(event, index)}
					onpointermove={(event) => drag(event, index)}
					onpointerup={() => endDrag(index)}
					onpointercancel={() => endDrag(index)}
					onkeydown={(event) => handleKeydown(event, index)}
				></button>
			{/each}
		</div>
	</div>
	<div class="flex min-w-0 flex-wrap items-center gap-1.5" data-slot="curve-editor-point-fields">
		{#if selectedPoint}
			<NumberField
				class="w-20 shrink-0"
				value={shownPoint.at}
				label={labels.at}
				step={gap}
				min={selectedIndex > 0 ? value[selectedIndex - 1].at + gap : 0}
				max={selectedIndex < value.length - 1 ? value[selectedIndex + 1].at - gap : 1}
				formatOptions={{ style: 'percent', maximumFractionDigits: 1 }}
				{disabled}
				onValueCommit={(at) => commit(moved(selectedIndex, { at, value: shownPoint.value }))}
			/>
			<NumberField
				class="min-w-0 grow basis-20"
				value={shownPoint.value}
				label={labels.value}
				step={valueStep}
				{min}
				{max}
				{formatOptions}
				{disabled}
				onValueCommit={(next) => commit(moved(selectedIndex, { at: shownPoint.at, value: next }))}
			/>
		{/if}
		<IconButton
			label={labels.add}
			size="sm"
			disabled={disabled || !place}
			class="ml-auto touch:size-touch-target"
			data-slot="curve-editor-add"
			onclick={() => place && insert(place.at)}
		>
			<MingcuteAddLine aria-hidden="true" />
		</IconButton>
		<IconButton
			label={labels.remove}
			size="sm"
			disabled={disabled || value.length <= minPoints}
			class="touch:size-touch-target"
			onclick={() => remove(selectedIndex)}
		>
			<MingcuteDelete2Line aria-hidden="true" />
		</IconButton>
	</div>
</div>
