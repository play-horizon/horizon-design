<!--
@component
The editor kit's compact number field (Ark NumberInput): a small field of the kit
(`fieldVariants`, 26 px, 48 px under the touch density) with no step buttons, the number in
monospace digits at the field's end, or at its start in a read-only one, which has no box (one too long for the field ends with an ellipsis while the field hasn't the focus, and shows whole in its `title` under the pointer),
an optional scrubber at its start (a short text, such as an axis letter, that scrubs the value by
`step` when dragged sideways, committed as it is let go) and an optional unit at its end. The arrows
and the scrubber step the value by ten steps with Shift, and by a tenth with Alt (the scrubber by a
whole one where `formatOptions` can't write a tenth of it). A press that moves less than 3 px scrubs nothing: it focuses
the field. Escape gives the scrub up: the field shows its value again at once, `onValueChange`
reports the value the scrub started from, or another the app set meanwhile, and nothing is committed (a number typed
before the scrub and not committed goes with it); the pointer scrubs nothing more until it
is pressed again. `startScrub` lets an element outside, such as the field's label, scrub it too.
`Vector3Input` and `PropertyGrid` draw their numbers with it; it isn't exported.

The text is written in Ark's locale (its `LocaleProvider`, `en-US` without one) with
`formatOptions`, which is also how a typed text is read. While the field is typed in, its text
stays as typed ("1.", "-"); `onValueChange` reports each change that is a number, and
`onValueCommit` the value once, when the scrubber is let go, when the focus leaves or on Enter, only
if it changed: a field the focus only passes through commits nothing, even when it shows its value
rounded, nor does a change left empty or that ends on a number written as the one it started from,
for which `onValueChange` reports the value it started from, unrounded. A `mixed` field
shows no value and `placeholder`, until it is typed in or scrubbed, from 0. A number typed before the page hydrates is
kept, written with `formatOptions` as leaving the field writes it: reported through
`onValueChange`, and committed too when the focus had already left the field.
-->
<script lang="ts">
	import {
		NumberInput,
		useNumberInput,
		type NumberInputValueChangeDetails
	} from '@ark-ui/svelte/number-input';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import { useFieldContext } from '@ark-ui/svelte/field';
	import { useLocaleContext } from '@ark-ui/svelte/locale';
	import { onMount } from 'svelte';
	import { on } from 'svelte/events';
	import { cn } from '#lib/utils.js';
	import { fieldVariants } from '../../components/input/field-variants.js';
	import { focusInputOnFramePress } from '../../components/input/frame-press.js';
	import { handFocusToMachine } from '../../components/input/focused-before-hydration.js';
	import { textsTypedBeforeHydration } from '../../components/input/typed-before-hydration.js';
	import { isTextCut } from '../cut-text';

	let {
		class: className = '',
		value,
		label,
		id,
		step = 0.1,
		min,
		max,
		formatOptions = { maximumFractionDigits: 3, useGrouping: false },
		disabled = false,
		readOnly = false,
		mixed = false,
		placeholder = '',
		scrubber,
		unit,
		onValueChange,
		onValueCommit
	}: {
		/** Classes merged onto the root. */
		class?: string;
		/** The value. */
		value: number;
		/** The input's accessible name, unless a `<label>` names it by `id`. */
		label?: string;
		/** The input's id, for a `<label for>` of the app. */
		id?: string;
		/** How much an arrow press, or a move of the pointer that scrubs, changes the value. */
		step?: number;
		/** The lowest value; a lower one is raised to it when committed. */
		min?: number;
		/** The highest value; a higher one is lowered to it when committed. */
		max?: number;
		/** How the value is written, as `Intl.NumberFormat`'s options. */
		formatOptions?: Intl.NumberFormatOptions;
		/** Turns the field off. */
		disabled?: boolean;
		/** Shows the value as text with no box, without letting it change. */
		readOnly?: boolean;
		/** Shows no value, and `placeholder`, until the field is typed in. */
		mixed?: boolean;
		/** The text shown while the field shows no value. */
		placeholder?: string;
		/** The scrubber at the field's start: its text and its classes (its colour). */
		scrubber?: { text: string; class: string };
		/** The unit written after the number, such as "m". */
		unit?: string;
		/**
		 * Called with each change that is a number, as it happens, and whether the scrubber is being
		 * dragged: `onValueCommit` then follows as it is let go, unless the drag came back to the value it
		 * started from, was given up with Escape (which reports here the value put back) or the field was removed
		 * meanwhile.
		 */
		onValueChange?: (value: number, isDragging: boolean) => void;
		/** Called with the value once a change is committed (scrubber let go, focus leaves, or Enter). */
		onValueCommit?: (value: number) => void;
	} = $props();

	// A value is written in the locale the field reads with, so a field the focus only passes
	// through reads back the text it was given, and changes nothing.
	const locale = useLocaleContext();
	const field = useFieldContext();
	const formatter = $derived(
		// A number that rounds to −0 (a rotation's angle can come out as one) is written 0.
		new Intl.NumberFormat(locale().locale, { signDisplay: 'negative', ...formatOptions })
	);

	/** `number` as the field writes it. */
	const written = (number: number) => formatter.format(number);

	// The text being typed, kept as typed rather than as the number it parses to, which would
	// rewrite it under the caret; `null` while the field shows `value`.
	let typed = $state<string | null>(null);
	const text = $derived(typed ?? (mixed ? '' : written(value)));

	/** Whether the field cuts its text short, measured as the pointer comes over it. */
	let isCut = $state(false);

	/**
	 * The change under way: the value it started from, or the one the app set meanwhile, its text
	 * (`null` once the app set one, which the change then replaces), the last value reported, and the
	 * texts of every value it had, as reported and as the app wrote it, which may come into `value` late. Not shown, so not reactive.
	 */
	let changing: {
		from: number;
		text: string | null;
		reported: number;
		texts: Set<string>;
	} | null = null;

	/** A change that starts from `value`. */
	const startedChange = () => ({
		from: value,
		text,
		reported: value,
		texts: new Set([written(value)])
	});

	/** `change`, once compared with the app's value. */
	function compared(change: NonNullable<typeof changing>) {
		if (!change.texts.has(written(value))) {
			change.from = value;
			change.text = null;
			change.texts.add(written(value));
		}
		return change;
	}

	/** `formatOptions` as they round, in digits that `Number` reads. */
	const roundingFormatter = $derived(
		new Intl.NumberFormat('en-US', {
			...formatter.resolvedOptions(),
			numberingSystem: 'latn',
			style: 'decimal',
			signDisplay: 'auto',
			useGrouping: false
		})
	);

	/**
	 * Whether `formatOptions` can write the number a tenth of a step away, on both sides, which would
	 * otherwise be rounded away.
	 */
	function isFineWritten(): boolean {
		const scale = formatter.resolvedOptions().style === 'percent' ? 100 : 1;
		const current = numberInput().valueAsNumber || 0;
		return [current - step / 10, current + step / 10].every((next) => {
			const written = Number(roundingFormatter.format(next * scale));
			return Math.abs(written - next * scale) < (step * scale) / 1000;
		});
	}

	/** Whether the scrubber is held. Not shown, so not reactive. */
	let isScrubbing = false;
	/** Whether the scrub was given up, the scrubber still held: it changes nothing more. */
	let isGivenUp = false;
	/** How far the pointer goes sideways before it scrubs, in pixels: a press can shake a little. */
	const scrubThreshold = 3;
	/** How far it went since the press, until it passed the threshold. */
	let travelled = 0;
	/** How many steps a move of the pointer scrubs by: the arrows' ten with Shift, a tenth with Alt. */
	let stepsPerMove = $state(1);

	/**
	 * Starts scrubbing from a press on an element outside the field, such as its label. A press of
	 * another button than the main one starts nothing.
	 */
	export function startScrub(event: MouseEvent & { currentTarget: EventTarget & HTMLElement }) {
		if (disabled || readOnly) return;
		pressScrubber(event);
		numberInput().getScrubberProps().onmousedown?.(event);
	}

	function pressScrubber(event: MouseEvent) {
		isScrubbing = event.button === 0;
		isGivenUp = false;
		travelled = 0;
	}

	/**
	 * Reads a move on its way to Ark, which steps by one `step` at each, however small it is and
	 * whatever is held with it.
	 */
	function readMove(event: MouseEvent) {
		if (!isScrubbing) return;
		if (isGivenUp) return event.stopPropagation();
		if (Math.abs(travelled) < scrubThreshold) {
			travelled += event.movementX;
			if (Math.abs(travelled) < scrubThreshold) return event.stopPropagation();
		}
		stepsPerMove = event.shiftKey ? 10 : event.altKey && isFineWritten() ? 0.1 : 1;
	}

	/** Commits what the scrubber changed as it is let go, which Ark does only as the focus leaves. */
	function endScrub() {
		if (!isScrubbing) return;
		isScrubbing = false;
		stepsPerMove = 1;
		if (!isGivenUp) commit(numberInput());
	}

	/** Puts back the value the scrub started from, or the one the app set meanwhile, while the scrubber is still held. */
	function giveUpScrub() {
		if (!isScrubbing || isGivenUp) return;
		isGivenUp = true;
		const change = changing && compared(changing);
		typed = null;
		changing = null;
		if (change && change.reported !== change.from) onValueChange?.(change.from, true);
	}

	/** Read before what is open, such as a tooltip, keeps the key for itself. */
	function giveUpOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape') giveUpScrub();
	}

	/** While the pointer is locked, the browser keeps Escape for itself, and only unlocks it. */
	function giveUpOnUnlock() {
		if (!environment().getDocument().pointerLockElement) giveUpScrub();
	}

	function change(details: NumberInputValueChangeDetails) {
		// Ark writes the value again as the focus leaves, which changes nothing typed.
		if (details.value === text) return;
		changing ??= startedChange();
		typed = details.value;
		if (Number.isFinite(details.valueAsNumber)) report(compared(changing), details.valueAsNumber);
	}

	/** Reports `next`, or the value the change started from when it is written the same. */
	function report(change: NonNullable<typeof changing>, next: number) {
		change.reported = written(next) === change.text ? change.from : next;
		change.texts.add(written(change.reported));
		onValueChange?.(change.reported, isScrubbing);
		// The app may have written it otherwise: snapped, clamped or in single precision.
		change.texts.add(written(value));
	}

	function commit(details: Pick<NumberInputValueChangeDetails, 'valueAsNumber'>) {
		const change = changing && compared(changing);
		typed = null;
		changing = null;
		if (!change) return;
		// Ark brings a value back into its range as the focus leaves, not on Enter.
		const next = Math.min(Math.max(details.valueAsNumber, min ?? -Infinity), max ?? Infinity);
		if (Number.isFinite(next) && written(next) !== change.text) {
			onValueCommit?.(next);
		} else if (change.text !== null && change.reported !== change.from) {
			onValueChange?.(change.from, false);
		}
	}

	const componentId = $props.id();
	const hydrationKey = `${componentId}-input`;
	/** The server-rendered input, when it holds the focus (the user focused it before hydration). */
	const focusedInput = () => document.querySelector(`[data-hydration-key="${hydrationKey}"]:focus`);
	const numberInput = useNumberInput(() => ({
		id: componentId,
		value: text,
		step: step * stepsPerMove,
		min,
		max,
		// An empty field holds no value to be out of range; Ark would take it as 0. The key is there
		// only then: any value of it, `undefined` too, replaces the state of the `Field` around.
		...(text === '' && !field?.()?.invalid && { invalid: false }),
		formatOptions,
		disabled,
		readOnly,
		allowMouseWheel: false,
		ids: id ? { input: id } : undefined,
		onValueChange: change,
		onValueCommit: commit
	}));

	/**
	 * Starts the machine from `typedText`, typed into the input before hydration, and reports it as
	 * typing does. Ark writes it back formatted as the page hydrates (a fraction rounded away in a
	 * field of whole numbers), as leaving the field does: that text is the one reported, and, in a
	 * field the focus had already left, which would have committed it then, committed now.
	 */
	function keepTypedBeforeHydration(typedText: string) {
		changing = startedChange();
		typed = typedText;
		typed = numberInput().value;
		const details = { valueAsNumber: numberInput().valueAsNumber };
		if (Number.isFinite(details.valueAsNumber)) report(changing, details.valueAsNumber);
		if (!focusedInput()) commit(details);
	}

	// Read once, as the component starts.
	const typedBeforeHydration = textsTypedBeforeHydration([hydrationKey])?.[0];
	if (typedBeforeHydration !== undefined) keepTypedBeforeHydration(typedBeforeHydration);

	const environment = useEnvironmentContext();
	// The pointer can be let go anywhere in the window.
	$effect(() => {
		const window = environment().getWindow();
		const stopListening = [
			on(window, 'mousemove', readMove, { capture: true }),
			on(window, 'mouseup', endScrub),
			on(window, 'keydown', giveUpOnEscape, { capture: true }),
			on(environment().getDocument(), 'pointerlockchange', giveUpOnUnlock)
		];
		return () => {
			for (const stop of stopListening) stop();
		};
	});

	// A field the user focused before hydration is handed to the machine once it has started (in
	// `useNumberInput`'s own `onMount`, registered first).
	onMount(() => handFocusToMachine([hydrationKey]));
</script>

<NumberInput.RootProvider
	value={numberInput}
	data-slot="number-field"
	class={cn('min-w-0', className)}
>
	<NumberInput.Control
		class={fieldVariants({
			size: 'sm',
			frame: true,
			// Read-only, a number is text with no box, as `Editable`'s; the focus still rings it.
			className: cn(
				'gap-0 overflow-hidden px-0',
				readOnly &&
					'border-transparent bg-transparent hover:border-transparent has-[input:disabled]:border-transparent'
			)
		})}
		data-field-frame
		onpointerdown={focusInputOnFramePress}
	>
		{#if scrubber}
			<NumberInput.Scrubber
				aria-hidden="true"
				data-slot="number-field-scrubber"
				onmousedown={pressScrubber}
				class={cn(
					'flex h-full shrink-0 cursor-ew-resize items-center px-1.5 text-xs font-semibold @max-[30rem]/property-grid:px-1',
					scrubber.class,
					(disabled || readOnly) && 'pointer-events-none'
				)}
			>
				{scrubber.text}
			</NumberInput.Scrubber>
		{/if}
		<NumberInput.Input
			data-hydration-key={hydrationKey}
			aria-label={label}
			placeholder={mixed ? placeholder : undefined}
			title={isCut ? text : undefined}
			onpointerover={(event: PointerEvent & { currentTarget: EventTarget & HTMLInputElement }) =>
				(isCut = isTextCut(event.currentTarget))}
			class={cn(
				'h-full min-w-0 flex-1 bg-transparent font-mono text-xs text-ellipsis outline-none placeholder:font-sans placeholder:text-muted disabled:cursor-not-allowed',
				// With no box, a number is beside its own letter, not the next.
				!readOnly && 'text-right',
				scrubber ? 'pr-2 @max-[30rem]/property-grid:pr-1 @max-[18rem]/property-grid:pr-0' : 'px-2',
				unit && 'pr-0'
			)}
		/>
		{#if unit}
			<span class="shrink-0 pr-2 pl-1 text-xs text-muted">{unit}</span>
		{/if}
	</NumberInput.Control>
</NumberInput.RootProvider>
