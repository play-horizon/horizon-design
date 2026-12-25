<!--
@component
The editor kit's compact number field (Ark NumberInput): a small field of the kit
(`fieldVariants`, 26 px, 48 px under the touch density) with no step buttons, the number in
the code font (one too long for the field ends with an ellipsis while the field hasn't the focus),
an optional scrubber at its start (a short text, such as an axis letter, that scrubs the value by
`step` when dragged sideways, committed as it is let go) and an optional unit at its end. The arrows step the value (ten steps
with Shift, a tenth with Alt). `Vector3Input` and `PropertyGrid` draw their numbers with it; it
isn't exported.

The text is written in Ark's locale (its `LocaleProvider`, `en-US` without one) with
`formatOptions`, which is also how a typed text is read. While the field is typed in, its text
stays as typed ("1.", "-"); `onValueChange` reports each change that is a number, and
`onValueCommit` the value once, when the scrubber is let go, when the focus leaves or on Enter, only
if it changed: a field the focus only passes through commits nothing, even when it shows its value
rounded. A `mixed` field
shows no value and `placeholder`, until it is typed in. A number typed before the page hydrates is
kept, written with `formatOptions` as leaving the field writes it: reported through
`onValueChange`, and committed too when the focus had already left the field.
-->
<script lang="ts">
	import {
		NumberInput,
		useNumberInput,
		type NumberInputValueChangeDetails
	} from '@ark-ui/svelte/number-input';
	import { useFieldContext } from '@ark-ui/svelte/field';
	import { useLocaleContext } from '@ark-ui/svelte/locale';
	import { onMount } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { fieldVariants } from '../../components/input/field-variants.js';
	import { focusInputOnFramePress } from '../../components/input/frame-press.js';
	import { handFocusToMachine } from '../../components/input/focused-before-hydration.js';
	import { textsTypedBeforeHydration } from '../../components/input/typed-before-hydration.js';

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
		/** How much an arrow press, or a pixel of scrubbing, changes the value. */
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
		 * dragged: `onValueCommit` then follows as it is let go, unless the field was removed meanwhile.
		 */
		onValueChange?: (value: number, isDragging: boolean) => void;
		/** Called with the value once a change is committed (scrubber let go, focus leaves, or Enter). */
		onValueCommit?: (value: number) => void;
	} = $props();

	// A value is written in the locale the field reads with, so a field the focus only passes
	// through reads back the text it was given, and changes nothing.
	const locale = useLocaleContext();
	const field = useFieldContext();
	const formatter = $derived(new Intl.NumberFormat(locale().locale, formatOptions));

	// The text being typed, kept as typed rather than as the number it parses to, which would
	// rewrite it under the caret; `null` while the field shows `value`.
	let typed = $state<string | null>(null);
	// `+ 0` writes −0 (a rotation's angle can come out as one) as 0.
	const text = $derived(typed ?? (mixed ? '' : formatter.format(value + 0)));

	/** Whether the scrubber is held. Not shown, so not reactive. */
	let isScrubbing = false;

	/** Commits what the scrubber changed as it is let go, which Ark does only as the focus leaves. */
	function endScrub() {
		if (!isScrubbing) return;
		isScrubbing = false;
		commit(numberInput());
	}

	function change(details: NumberInputValueChangeDetails) {
		// Ark writes the value again as the focus leaves, which changes nothing typed.
		if (details.value === text) return;
		typed = details.value;
		if (Number.isFinite(details.valueAsNumber)) onValueChange?.(details.valueAsNumber, isScrubbing);
	}

	function commit(details: Pick<NumberInputValueChangeDetails, 'valueAsNumber'>) {
		const changed = typed !== null;
		typed = null;
		if (!changed || !Number.isFinite(details.valueAsNumber)) return;
		// Ark brings a value back into its range as the focus leaves, not on Enter.
		onValueCommit?.(Math.min(Math.max(details.valueAsNumber, min ?? -Infinity), max ?? Infinity));
	}

	const componentId = $props.id();
	const hydrationKey = `${componentId}-input`;
	/** The server-rendered input, when it holds the focus (the user focused it before hydration). */
	const focusedInput = () => document.querySelector(`[data-hydration-key="${hydrationKey}"]:focus`);
	const numberInput = useNumberInput(() => ({
		id: componentId,
		value: text,
		step,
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
	 * Starts the machine from `text`, typed into the input before hydration, and reports it as
	 * typing does. Ark writes it back formatted as the page hydrates (a fraction rounded away in a
	 * field of whole numbers), as leaving the field does: that text is the one reported, and, in a
	 * field the focus had already left, which would have committed it then, committed now.
	 */
	function keepTypedBeforeHydration(text: string) {
		typed = text;
		typed = numberInput().value;
		const details = { value: typed, valueAsNumber: numberInput().valueAsNumber };
		if (Number.isFinite(details.valueAsNumber)) onValueChange?.(details.valueAsNumber, false);
		if (!focusedInput()) commit(details);
	}

	// Read once, as the component starts.
	const typedBeforeHydration = textsTypedBeforeHydration([hydrationKey])?.[0];
	if (typedBeforeHydration !== undefined) keepTypedBeforeHydration(typedBeforeHydration);

	// A field the user focused before hydration is handed to the machine once it has started (in
	// `useNumberInput`'s own `onMount`, registered first).
	onMount(() => handFocusToMachine([hydrationKey]));
</script>

<!-- The pointer can be let go anywhere on the page. -->
<svelte:window onmouseup={endScrub} />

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
				onmousedown={(event: MouseEvent) => (isScrubbing = event.button === 0)}
				class={cn(
					'flex h-full shrink-0 cursor-ew-resize items-center px-1.5 text-xs font-semibold',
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
			class={cn(
				'h-full min-w-0 flex-1 bg-transparent font-mono text-xs text-ellipsis tabular-nums outline-none placeholder:font-sans placeholder:text-muted disabled:cursor-not-allowed',
				scrubber ? 'pr-1.5' : 'px-2',
				unit && 'pr-0'
			)}
		/>
		{#if unit}
			<span class="shrink-0 pr-2 pl-1 text-xs text-muted">{unit}</span>
		{/if}
	</NumberInput.Control>
</NumberInput.RootProvider>
