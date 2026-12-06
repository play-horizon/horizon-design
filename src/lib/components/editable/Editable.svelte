<!--
@component
Text that turns into a field when edited, then back (Ark Editable), the field drawn as every field
of the kit (`fieldVariants`) at its `size`, and the text at the same height, padding and text size,
so nothing moves as an edit starts; `translations` name the text and, without a visible `label`,
the field for assistive technology (a `label` names the field).
When an edit ends by a key (Enter, Escape), focus returns to the text, without starting a new edit
(with `activationMode="focus"`, the default, focusing the text otherwise edits it); when it ends by
a press outside, focus stays where the press put it. Keyboard focus on the text (after an edit,
or with `activationMode` `click` or `dblclick`) draws the field's ring on it. A value too long for
the field is cut short with an ellipsis, on one line like the field. A disabled text is dimmed; a
disabled or read-only text shows no hover look and no text cursor.
-->
<script lang="ts">
	import {
		Editable,
		type EditableInteractOutsideEvent,
		type EditableRootProps,
		type EditableValueChangeDetails
	} from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { fieldVariants } from '../input/field-variants.js';
	import { fieldSizes, type FieldSize } from '../input/sizes.js';

	let {
		class: className = '',
		size = 'md',
		label,
		translations,
		defaultValue,
		value = $bindable(),
		placeholder,
		activationMode = 'focus',
		readOnly = false,
		onValueChange,
		onInteractOutside,
		...rest
	}: {
		/** Classes merged onto the root. */
		class?: string;
		/** The height, radius, padding and text size of the field and of the text. */
		size?: FieldSize;
		/** The visible label above the text, which also names the field. */
		label?: string;
		/**
		 * The accessible names Ark gives its parts: `input` the field's while editing, when there is
		 * no `label` (such as "Display name"), `edit` the text's before it is edited (such as "Edit
		 * display name").
		 */
		translations: { input: string; edit: string };
		/** The first value, when `value` is unset. */
		defaultValue?: string;
		/** The value (bindable), updated as the user types. */
		value?: string;
		/** Shown while the value is empty. */
		placeholder?: string;
		/**
		 * What starts an edit: focusing the text (the default), a click or a double click on it, or
		 * nothing (only Ark's `edit` prop).
		 */
		activationMode?: EditableRootProps['activationMode'];
		/** Shows the value without letting it be edited. */
		readOnly?: boolean;
		/** Called with the new value as the user types. */
		onValueChange?: (details: EditableValueChangeDetails) => void;
		/**
		 * Called on a press or a focus outside the field while editing, before the edit ends;
		 * `event.preventDefault()` keeps it going.
		 */
		onInteractOutside?: (event: EditableInteractOutsideEvent) => void;
		/** Other props of Ark's `Editable.Root`, such as `onValueCommit`, `maxLength` or `disabled`. */
		[key: string]: unknown;
	} = $props();

	const sizing = $derived(fieldSizes[size]);

	let preview = $state<HTMLElement | null>(null);
	// True while focus returns to the text after an edit: focusing it then mustn't start another.
	// Ark reads its props as it handles the focus, so the mode it reads is the one set here.
	let returningFocus = $state(false);
	// True while an edit ends by a press outside on nothing focusable, after which Ark returns focus
	// too: from a pointer, focus stays where the press put it, so no focus ring shows after a click.
	let pressedOutside = false;

	function interactOutside(event: EditableInteractOutsideEvent) {
		onInteractOutside?.(event);
		// Ark ends the edit, then returns focus, exactly when the event isn't prevented and its
		// target can't take focus.
		pressedOutside = !event.defaultPrevented && !event.detail.focusable;
	}

	/**
	 * Where Ark puts focus once an edit ends: the text after a key, nowhere after a press outside.
	 */
	function finalFocus(): HTMLElement | null {
		if (pressedOutside) {
			pressedOutside = false;
			return null;
		}
		returningFocus = true;
		// Ark focuses the element as soon as this returns, synchronously.
		queueMicrotask(() => (returningFocus = false));
		return preview;
	}
</script>

<Editable.Root
	class={cn('flex flex-col gap-1.5', className)}
	data-slot="editable"
	{translations}
	{defaultValue}
	{value}
	{placeholder}
	activationMode={returningFocus ? 'none' : activationMode}
	{readOnly}
	finalFocusEl={finalFocus}
	onInteractOutside={interactOutside}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	{...rest}
>
	{#if label}
		<Editable.Label class="text-sm font-medium text-fg" data-slot="editable-label">
			{label}
		</Editable.Label>
	{/if}
	<!-- Ark marks the preview `aria-readonly`, which ARIA forbids on its generic element; the field
	     carries the read-only state, and a read-only preview isn't focusable. Zag marks the preview
	     `data-readonly` when it is disabled, not when it is read-only, so the prop picks the look.
	     The text's one line is centred in the field's height by `content-center`. -->
	<Editable.Preview
		bind:ref={preview}
		aria-readonly={null}
		class={cn(
			'block content-center truncate border border-transparent transition-colors data-disabled:cursor-not-allowed data-disabled:opacity-50',
			sizing.height,
			sizing.radius,
			sizing.padding,
			sizing.text,
			readOnly
				? 'cursor-default'
				: 'cursor-text hover:border-border hover:bg-sunken data-disabled:hover:border-transparent data-disabled:hover:bg-transparent',
			focusRing.field,
			'focus-visible:bg-sunken'
		)}
		data-slot="editable-preview"
	/>
	<Editable.Input class={fieldVariants({ size })} data-slot="editable-input" />
</Editable.Root>
