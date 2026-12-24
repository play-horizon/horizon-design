<!--
@component
A row of one-character fields for a code, such as the sign-up code (Ark PinInput), each a 40 px
square drawn as every field of the kit (`fieldVariants` at `lg`, its text included), narrower
where the row has less room, with `children` (a hint) under the row, which describes the fields. `groupSize` parts the fields
into groups with a short line between them, for a code written `K7M2-9QXA`. `value` binds the characters; without it, Ark's `defaultValue`
sets the first ones. Ark's `translations.inputLabel` names each field ("Digit 2 of 6"), and its
`invalid` turns the fields' borders danger.
-->
<script lang="ts">
	import { onMount, untrack, type Snippet } from 'svelte';
	import {
		PinInput,
		useFieldContext,
		type PinInputRootProps,
		type PinInputValueChangeDetails
	} from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { fieldVariants } from '../input/field-variants.js';
	import { handFocusToMachine } from '../input/focused-before-hydration.js';
	import { textsTypedBeforeHydration } from '../input/typed-before-hydration.js';

	type Type = NonNullable<PinInputRootProps['type']>;
	// The characters Ark takes for each `type`, when no `pattern` is given.
	const characterPattern: Record<Type, RegExp> = {
		numeric: /^[0-9]$/,
		alphabetic: /^[A-Za-z]$/,
		alphanumeric: /^[a-zA-Z0-9]$/
	};

	let {
		class: className = '',
		label,
		children,
		count = 4,
		groupSize,
		value = $bindable(),
		onValueChange,
		translations,
		...rest
	}: {
		/** Classes added to the root, around the label, the fields and the hint. */
		class?: string;
		/** The code's label. */
		label?: string;
		/** Content under the fields, such as a hint or an error, which describes them. */
		children?: Snippet;
		/** How many characters the code has: one field each. */
		count?: number;
		/**
		 * How many fields a group has, a short line parting the groups; one group when unset. A code
		 * pasted into groups may hold spaces and hyphens, which are dropped (Ark's `sanitizeValue`
		 * replaces this).
		 */
		groupSize?: number;
		/**
		 * The characters, one per field (`""` for an empty one), characters typed before the page
		 * hydrates included.
		 */
		value?: string[];
		/** Called on every change of the value, after `value` is updated. */
		onValueChange?: (details: PinInputValueChangeDetails) => void;
		/** `inputLabel(index, length)` names each field, such as "Digit 2 of 6". */
		translations: Required<Pick<NonNullable<PinInputRootProps['translations']>, 'inputLabel'>> &
			NonNullable<PinInputRootProps['translations']>;
		/** Other props of Ark's `PinInput.Root`. */
		[key: string]: unknown;
	} = $props();

	const id = $props.id();
	// The hint describes the fields, after the texts of the `Field` around them, if any.
	const field = useFieldContext();
	const describedBy = $derived(
		[field?.()?.ariaDescribedby, children && `${id}-hint`].filter(Boolean).join(' ') || undefined
	);

	const sanitizePasted = $derived(
		(rest.sanitizeValue as PinInputRootProps['sanitizeValue']) ??
			(groupSize === undefined ? undefined : withoutSeparators)
	);

	/** `pasted` without the spaces and hyphens a code written in groups is copied with. */
	function withoutSeparators(pasted: string): string {
		return pasted.replaceAll(/[\s-]/g, '');
	}

	/** The characters a field takes: the code's `pattern`, or its `type`'s. */
	function takenCharacters(): RegExp {
		return typeof rest.pattern === 'string'
			? new RegExp(rest.pattern)
			: characterPattern[(rest.type as Type | undefined) ?? 'numeric'];
	}

	// Ark pastes from the focused field on, so a whole code pasted over a typed one would keep that
	// one's first characters: it starts from the first field instead. Ark also pastes into a
	// read-only code, which takes nothing here.
	function preparePaste(event: ClipboardEvent & { currentTarget: HTMLElement }) {
		if (rest.readOnly) {
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		const pasted = event.clipboardData?.getData('text/plain') ?? '';
		const characters = Array.from(sanitizePasted?.(pasted) ?? pasted);
		const takes = takenCharacters();
		if (characters.length >= count && characters.every((character) => takes.test(character))) {
			event.currentTarget.querySelector<HTMLElement>('[data-part=input]')?.focus();
		}
	}

	const indexes = $derived(Array.from({ length: count }, (_, index) => index));
	// The characters typed into the fields before hydration are read once, as the component starts,
	// and kept: the machine starts from them.
	const hydrationKey = (index: number) => `${id}-input-${index}`;
	const typed = untrack(codeTypedBeforeHydration);
	if (typed) value = typed;
	// A field the user focused before hydration is handed to the machine once it has started. A code
	// typed then went into the first field, which keeps the focus: the focus moves on to the field
	// after the code, where typing goes on.
	onMount(() => {
		// Counted as Ark counts the filled fields, which bound the field it takes a focus on.
		const filled = typed?.filter((character) => character.trim() !== '').length;
		const next = filled === undefined ? undefined : hydrationKey(Math.min(filled, count - 1));
		handFocusToMachine(indexes.map(hydrationKey), next);
	});

	/**
	 * The code typed before hydration, one character per field. Without the script, the whole code
	 * lands in the first field: it is spread over the fields, as if typed into each in turn, keeping
	 * the characters a field takes (by the code's `pattern`, or its `type`).
	 */
	function codeTypedBeforeHydration(): string[] | undefined {
		const texts = textsTypedBeforeHydration(indexes.map(hydrationKey));
		if (!texts) return undefined;
		const takes = takenCharacters();
		const characters = Array.from(texts.join('')).filter((character) => takes.test(character));
		return indexes.map((index) => characters[index] ?? '');
	}
</script>

<PinInput.Root
	{translations}
	class={cn('relative flex flex-col gap-1.5', className)}
	data-slot="pin-input"
	{count}
	{value}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	{...rest}
	sanitizeValue={sanitizePasted}
>
	{#if label}
		<PinInput.Label class="text-sm font-medium" data-slot="pin-input-label">
			{label}
		</PinInput.Label>
	{/if}
	<PinInput.Control
		class="flex items-center gap-2"
		aria-describedby={describedBy}
		onpastecapture={preparePaste}
	>
		{#each indexes as index (index)}
			{#if groupSize !== undefined && index > 0 && index % groupSize === 0}
				<span
					class="h-0.5 w-2 shrink-0 rounded-full bg-border-strong"
					aria-hidden="true"
					data-slot="pin-input-separator"
				></span>
			{/if}
			<PinInput.Input
				{index}
				data-hydration-key={hydrationKey(index)}
				class={fieldVariants({
					size: 'lg',
					className: 'w-control-lg justify-center px-0 text-center font-medium'
				})}
			/>
		{/each}
	</PinInput.Control>
	{#if children}
		<!-- Only an id for the hint: its elements stay in the root's column. -->
		<div id="{id}-hint" class="contents" data-slot="pin-input-hint">{@render children()}</div>
	{/if}
	<PinInput.HiddenInput />
</PinInput.Root>
