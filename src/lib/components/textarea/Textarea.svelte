<!--
@component
A multi-line text field, drawn as every field of the kit (`fieldVariants`, at its `md` radius,
padding and text size); `value` binds its text. The border turns stronger under the pointer, and
primary with a soft ring on focus; an invalid value (`invalid`, or an invalid `Field` around it)
turns it danger and sets `aria-invalid`. Inside a `Field`, it takes the field's label, description
and error.
-->
<script lang="ts">
	import { Field } from '@ark-ui/svelte';
	import { fieldVariants } from '../input/field-variants.js';

	let {
		class: className = '',
		value = $bindable(),
		invalid = false,
		...rest
	}: {
		/** Classes merged onto Ark's `Field.Textarea`. */
		class?: string;
		/** The text (bindable). */
		value?: string;
		/** Marks the value as invalid: a danger border and `aria-invalid`. */
		invalid?: boolean;
		/** Other props of Ark's `Field.Textarea`, such as `placeholder`, `rows` or `autoresize`. */
		[key: string]: unknown;
	} = $props();
</script>

<!-- The danger state follows the textarea's `aria-invalid`, which an invalid `Field` sets too. The
     text grows past one line: the recipe's height gives way to a minimum. -->
<Field.Textarea
	class={fieldVariants({ className: ['h-auto min-h-20 resize-y py-2', className] })}
	data-slot="textarea"
	aria-invalid={invalid || undefined}
	bind:value
	{...rest}
/>
