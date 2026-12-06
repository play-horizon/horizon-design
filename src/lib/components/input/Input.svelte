<!--
@component
A text input on a sunken field (`fieldVariants`), with optional icons or controls at its start and
end (`start`, `end`). The border turns stronger under the pointer, and primary with a soft ring on
focus; an invalid value (`invalid`, or an invalid `Field` around it) turns it danger and sets
`aria-invalid`. Inside a `Field`, it takes the field's label, description and error; inside an
`InputGroup`, it takes the group's `size` unless it is given its own, and the group draws the
focus ring round all its parts.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Field } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { inputGroupContext } from '../input-group/context.js';
	import { fieldVariants } from './field-variants.js';
	import type { FieldSize } from './sizes.js';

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
		/** The text (bindable), updated as the user types. */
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

<div class={frame} data-slot="input">
	{#if start}{@render start()}{/if}
	<Field.Input
		class="min-w-0 flex-1 self-stretch bg-transparent outline-none placeholder:text-muted disabled:cursor-not-allowed"
		aria-invalid={invalid || undefined}
		bind:value
		{...rest}
	/>
	{#if end}{@render end()}{/if}
</div>
