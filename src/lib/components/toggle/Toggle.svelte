<!--
@component
A button with text that stays pressed or not (Ark Toggle), such as a filter; `pressed` binds its
state (without it, Ark's `defaultPressed` sets the first one). It takes `Button`'s looks and sizes
(its classes are `buttonVariants`'), and pressed, it takes `Button`'s `tint`: the primary tint with
primary text, its border in the full colour under the pointer. An icon-only toggle is an
`IconToggle`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { Toggle } from '@ark-ui/svelte';
	import { buttonVariants } from '../button/button-variants';
	import { togglePressed, type ToggleSize, type ToggleVariant } from './toggle-variants';

	let {
		class: className = '',
		children,
		variant = 'default',
		size = 'md',
		pressed = $bindable(),
		...rest
	}: {
		/** Classes merged onto Ark's `Toggle.Root`. */
		class?: ClassValue | null;
		/** The toggle's content: its text, with optional icons. */
		children: Snippet;
		/** The look, as `Button`'s of the same name. */
		variant?: ToggleVariant;
		/** The height, as `Button`'s of the same size: xs 22, sm 26, md 30, lg 40, xl 52 px. */
		size?: ToggleSize;
		/** Whether it is pressed (bindable); when unset, `defaultPressed` gives the first state. */
		pressed?: boolean;
		/** Other props of Ark's `Toggle.Root`, such as `disabled` or `onPressedChange`. */
		[key: string]: unknown;
	} = $props();
</script>

<Toggle.Root
	class={buttonVariants({
		variant,
		size,
		className: [togglePressed[variant].rest, togglePressed[variant].hover, className]
	})}
	bind:pressed
	{...rest}
	data-slot="toggle"
	data-variant={variant}
>
	{@render children()}
</Toggle.Root>
