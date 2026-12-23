<!--
@component
An icon-only button with a tooltip that names it: `label` is both the tooltip's text and the
button's accessible name, so the two never differ. `variant` sets its look as `Button`'s does,
and `size` its square size (xs 22 px to lg 40 px). `disabled` turns it off while it stays
focusable and hoverable (`aria-disabled`), so its tooltip still says what it is: dimmed, it
ignores clicks and key presses, and its form isn't submitted. `side` places the tooltip, and
`positioning` takes Ark's other options, as `Tooltip`'s does. It can be another component's
part, such as an overlay's close button, through that part's `asChild`: the id and `data-slot`
it receives are the button's, and its tooltip finds it by that id.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { withFocusableDisabled } from '#lib/focus/focusable-disabled.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import type { TooltipPositioning } from '../tooltip/tooltip-behaviour.svelte.js';
	import {
		iconButtonVariants,
		type ButtonSize,
		type ButtonVariant
	} from '../button/button-variants';

	let {
		label,
		variant = 'ghost',
		size = 'md',
		side = 'top',
		positioning,
		class: className = '',
		disabled = false,
		type = 'button',
		id,
		children,
		...rest
	}: {
		/** The button's action, translated, such as "Delete": its tooltip and its accessible name. */
		label: string;
		/** The look, as `Button`'s. */
		variant?: ButtonVariant;
		/** The square size. */
		size?: ButtonSize;
		/** The side of the button the tooltip shows on. */
		side?: 'top' | 'bottom' | 'left' | 'right';
		/**
		 * Ark's positioning options of the tooltip, over the kit's, such as a smaller
		 * `overflowPadding` in a small window; a `placement` wins over `side`.
		 */
		positioning?: TooltipPositioning;
		/** Classes merged onto the button. */
		class?: ClassValue | null;
		/** Turns the button off, keeping it focusable so its tooltip still names it. */
		disabled?: boolean;
		/** The button's type in a form; `button` by default, so it never submits by accident. */
		type?: 'button' | 'submit' | 'reset';
		/**
		 * The button's id, such as the one another component gives its part: the tooltip finds the
		 * button by it.
		 */
		id?: string | null;
		/** The icon, `aria-hidden`. */
		children: Snippet;
		/**
		 * Other attributes of the button, such as `onclick` or a `data-slot` of its own; an
		 * `aria-describedby` joins the tooltip's.
		 */
		[key: string]: unknown;
	} = $props();

	/** The ids that describe the button: the app's own, if any, then the tooltip's. */
	function describedBy(tooltip: string | null | undefined): string | undefined {
		const ids = [rest['aria-describedby'], tooltip].filter((value) => typeof value === 'string');
		return ids.length > 0 ? ids.join(' ') : undefined;
	}
</script>

<Tooltip
	content={label}
	positioning={{ placement: side, ...positioning }}
	triggerId={id ?? undefined}
>
	{#snippet trigger(props)}
		<button
			data-slot="icon-button"
			{...withFocusableDisabled(mergeProps(props, rest), disabled)}
			{type}
			aria-describedby={describedBy(props['aria-describedby'])}
			aria-label={label}
			class={iconButtonVariants({ variant, size, disabled, className })}
			data-variant={variant}
		>
			{@render children()}
		</button>
	{/snippet}
</Tooltip>
