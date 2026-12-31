<!--
@component
An icon-only toggle, such as a toolbar's Bold (Ark Toggle), with a tooltip that names it: `label` is
both the tooltip's text and the toggle's accessible name, so the two never differ, and `pressed`
binds its state (without it, Ark's `defaultPressed` sets the first one). It is `Toggle`'s icon-only
form, as `IconButton` is `Button`'s: the same looks (`variant`) and pressed look (`Button`'s `tint`,
its border in the full colour under the pointer), on a square of a control's side (`size`).
`disabled` turns it off while it stays focusable and hoverable (`aria-disabled`), so its tooltip
still says what it is: dimmed, it ignores clicks and key presses. Every other attribute (`aria-*`,
event handlers) goes to its button.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { Toggle } from '@ark-ui/svelte';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { withFocusableDisabled } from '#lib/focus/focusable-disabled.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import { iconButtonVariants } from '../button/button-variants';
	import { togglePressed, type ToggleSize, type ToggleVariant } from '../toggle/toggle-variants';

	let {
		label,
		variant = 'ghost',
		size = 'md',
		side = 'top',
		pressed = $bindable(),
		disabled = false,
		id,
		class: className = '',
		children,
		...rest
	}: {
		/** The toggle's name, translated, such as "Bold": its tooltip and its accessible name. */
		label: string;
		/** The look, as `Toggle`'s. */
		variant?: ToggleVariant;
		/** The square's side, as `Toggle`'s height: xs 22, sm 26, md 30, lg 40, xl 52 px. */
		size?: ToggleSize;
		/** The side of the toggle the tooltip shows on. */
		side?: 'top' | 'bottom' | 'left' | 'right';
		/** Whether it is pressed (bindable); when unset, `defaultPressed` gives the first state. */
		pressed?: boolean;
		/** Turns the toggle off, keeping it focusable so its tooltip still names it. */
		disabled?: boolean;
		/** The button's id; the tooltip finds its trigger by it. */
		id?: string;
		/** Classes merged onto the toggle's button. */
		class?: ClassValue | null;
		/** The icon, `aria-hidden`. */
		children: Snippet;
		/** Other props of Ark's `Toggle.Root`, such as `onPressedChange`, and attributes of the button. */
		[key: string]: unknown;
	} = $props();

	/** The ids that describe the button: the app's own, if any, then the tooltip's. */
	function describedBy(tooltip: string | null | undefined): string | undefined {
		const ids = [rest['aria-describedby'], tooltip].filter((value) => typeof value === 'string');
		return ids.length > 0 ? ids.join(' ') : undefined;
	}
</script>

<Tooltip content={label} positioning={{ placement: side }} triggerId={id}>
	{#snippet trigger(props)}
		<!-- The app's handlers run alongside the tooltip's and the toggle's own, and its own
		     description joins the tooltip's. -->
		<Toggle.Root
			{...withFocusableDisabled(mergeProps(props, rest), disabled)}
			bind:pressed
			aria-describedby={describedBy(props['aria-describedby'])}
			aria-label={label}
			class={iconButtonVariants({
				variant,
				size,
				disabled,
				className: [
					togglePressed[variant].rest,
					!disabled && togglePressed[variant].hover,
					className
				]
			})}
			data-slot="icon-toggle"
			data-variant={variant}
		>
			{@render children()}
		</Toggle.Root>
	{/snippet}
</Tooltip>
