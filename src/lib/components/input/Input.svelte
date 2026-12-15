<!--
@component
A text input on a sunken field (`fieldVariants`), with optional icons or controls at its start and
end (`start`, `end`). The border turns stronger under the pointer, and primary with a soft ring on
focus; an invalid value (`invalid`, or an invalid `Field` around it) turns it danger and sets
`aria-invalid`. Inside a `Field`, it takes the field's label, description and error; inside an
`InputGroup`, it takes the group's `size` unless it is given its own, and the group draws the
focus ring round all its parts. A press on the frame, around the text, focuses the text.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { on } from 'svelte/events';
	import { Field } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { inputGroupContext } from '../input-group/context.js';
	import { fieldVariants } from './field-variants.js';
	import { focusInputOnFramePress } from './frame-press.js';
	import type { FieldSize } from './sizes.js';
	import { withoutValue } from './without-value.js';

	let {
		class: className = '',
		size,
		value = $bindable(),
		invalid = false,
		start,
		end,
		...rest
	}: {
		/** Classes merged onto the field's frame. */
		class?: string;
		/** The field's height and text size: `md`, or its `InputGroup`'s size inside one. */
		size?: FieldSize;
		/**
		 * The text (bindable), updated as the user types, text typed before the page hydrates
		 * included (a number typed then into a `number` input binds in its shortest form).
		 */
		value?: string;
		/** Marks the value as invalid: a danger border and `aria-invalid`. */
		invalid?: boolean;
		/** An icon or control before the text, such as a search icon. */
		start?: Snippet;
		/** An icon or control after the text, such as a keyboard shortcut or a clear button. */
		end?: Snippet;
		/** Other attributes of the `<input>`, such as `type`, `placeholder` or `aria-label`. */
		[key: string]: unknown;
	} = $props();

	const group = inputGroupContext();
	// Svelte binds a number or range input's value as a number, `null` when it holds none, while
	// `value` is the field's text as typed (`1.50` stays `1.50`). So the setter reads the text from
	// the element, and the getter gives `null` for no text (an empty string would make Svelte clear
	// a number being typed, such as `1e`) and an empty string while unset (Svelte would otherwise
	// bind a range's middle position on mount).
	const numeric = $derived(['number', 'range'].includes(String(rest.type).toLowerCase()));
	let element: HTMLInputElement | undefined;
	function boundValue(): string | null | undefined {
		if (!numeric) return value;
		if (value === undefined) return '';
		return value === '' ? null : value;
	}
	// The element is known from the first effect on: Svelte reads text typed before hydration
	// earlier, and gives it as a number, whose shortest form (`1.5`) is bound then.
	function setBoundValue(next: string | number | null | undefined): void {
		value = element?.value ?? (next == null ? '' : String(next));
	}
	// The danger state follows the input's `aria-invalid`, which an invalid `Field` sets too. In a
	// group, the group draws the ring round all its parts.
	const frame = $derived(
		fieldVariants({
			size: size ?? group?.size,
			frame: true,
			className: cn(
				'[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted',
				group && 'has-[input:focus-visible]:ring-0',
				className
			)
		})
	);
</script>

<!-- A pointer's convenience, attached rather than a handler attribute: the keyboard reaches the
     input itself, so the frame takes no role. -->
<div
	class={frame}
	data-slot="input"
	data-field-frame
	{@attach (element) => on(element, 'pointerdown', focusInputOnFramePress)}
>
	{#if start}{@render start()}{/if}
	<!-- The element binds its own text, so Svelte keeps what the user typed before hydration (Ark's
	     part would spread its value instead, which erases it). -->
	<Field.Input
		class="min-w-0 flex-1 self-stretch bg-transparent outline-none placeholder:text-muted disabled:cursor-not-allowed [&::-webkit-search-cancel-button]:cursor-pointer disabled:[&::-webkit-search-cancel-button]:cursor-not-allowed"
		aria-invalid={invalid || undefined}
		{...rest}
	>
		{#snippet asChild(props)}
			<input
				{...withoutValue(props())}
				bind:value={boundValue, setBoundValue}
				{@attach (node) => {
					element = node;
				}}
			/>
		{/snippet}
	</Field.Input>
	{#if end}{@render end()}{/if}
</div>
