<!--
@component
A button. `variant` sets its look (default, primary for the one main action, tint, ghost, danger,
danger-solid, success-solid, warning-solid, art and floating over game art, link) and `size` its height (xs 22 px to lg 40 px). A button
shows text, with optional icons: an icon-only button is an `IconButton`. It is never wider than
its container: a longer text is cut at its end (in a `<span class="truncate">`, with an
ellipsis). A press shrinks it for a moment, unless motion is reduced. `loading` shows a spinner
over the content, which it hides without taking it away (the button keeps its width, and its
accessible name), sets `aria-busy` and turns the button off as a disabled `IconButton` is: with
`aria-disabled`, so it keeps the focus while its presses do nothing.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { withFocusableDisabled } from '#lib/focus/focusable-disabled.js';
	import Spinner from '../spinner/Spinner.svelte';
	import { buttonVariants, type ButtonSize, type ButtonVariant } from './button-variants';

	let {
		variant = 'default',
		size = 'md',
		loading = false,
		pill = false,
		class: className = '',
		disabled = false,
		type = 'button',
		children,
		...rest
	}: {
		/** The look. */
		variant?: ButtonVariant;
		/** The height. */
		size?: ButtonSize;
		/**
		 * Shows a spinner over the hidden content, so the width doesn't change, while an action runs:
		 * the button keeps the focus, is `aria-disabled` and ignores its presses.
		 */
		loading?: boolean;
		/** Fully rounded ends. */
		pill?: boolean;
		/** Classes merged onto the button: a string, or an array or object as Svelte's `class` takes. */
		class?: ClassValue | null;
		/** Turns the button off, out of the Tab order, `loading` or not. */
		disabled?: boolean;
		/** The button's type in a form; `button` by default, so it never submits by accident. */
		type?: 'button' | 'submit' | 'reset';
		/**
		 * The button's content: its text, with optional icons. A text that may run long (a
		 * translation) in a `<span class="truncate">` ends in an ellipsis when cut short.
		 */
		children?: Snippet;
		/** Other attributes of the button, such as `onclick` and `aria-label`. */
		[key: string]: unknown;
	} = $props();

	// The native `disabled` would drop the focus of the button just pressed to the page's body.
	const attributes = $derived(loading ? withFocusableDisabled(rest, true) : rest);
</script>

<button
	class={buttonVariants({
		variant,
		size,
		pill,
		disabled: loading,
		className: ['relative', className]
	})}
	data-slot="button"
	data-variant={variant}
	{type}
	aria-busy={loading || undefined}
	{...attributes}
	{disabled}
>
	<!-- The content stays in the layout and in the accessibility tree while loading, only
	     transparent, so the button keeps its width and its name. It may shrink below its text's
	     width, which it clips: a text run of a flex row can't end in an ellipsis, an element of its
	     own can. -->
	<span
		class={[
			'inline-flex min-w-0 items-center gap-[inherit] overflow-hidden',
			loading && 'opacity-0'
		]}
		data-slot="button-content"
	>
		{@render children?.()}
	</span>
	{#if loading}
		<span class="absolute inset-0 grid place-items-center" data-slot="button-spinner">
			<Spinner aria-hidden="true" />
		</span>
	{/if}
</button>
