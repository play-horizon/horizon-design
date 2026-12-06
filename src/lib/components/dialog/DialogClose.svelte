<!--
@component
A button that closes the `Dialog` (or `Sheet`) it is in: its visible content (`children`), or,
without children, a close icon at the dialog's top right, a small `IconButton` named by `label`,
which is then also its tooltip.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Dialog } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import IconButton from '../icon-button/IconButton.svelte';
	import MingcuteCloseLine from '~icons/mingcute/close-line';

	type Content =
		| {
				/** The button's visible content, such as its text, which names it. */
				children: Snippet;
				label?: never;
		  }
		| {
				/** Unset: a close icon at the dialog's top right. */
				children?: undefined;
				/** The icon's action, translated, such as "Close": its accessible name and tooltip. */
				label: string;
		  };

	let {
		class: className = '',
		label,
		children,
		...rest
	}: Content & {
		/** Classes merged onto the button, such as `buttonVariants(…)`. */
		class?: string;
		/** Other props of Ark's `Dialog.CloseTrigger`. */
		[key: string]: unknown;
	} = $props();

	// The icon form's own id, which its tooltip finds it by: Ark gives every close button of the
	// dialog the same id, which the dialog's own close button may have too.
	const id = $props.id();
</script>

{#if children}
	<Dialog.CloseTrigger
		class={cn('rounded-sm text-muted transition-colors', focusRing.control, className)}
		data-slot="dialog-close"
		{...rest}
	>
		{@render children()}
	</Dialog.CloseTrigger>
{:else if label}
	<Dialog.CloseTrigger {...rest}>
		{#snippet asChild(props)}
			<IconButton
				{...props()}
				{id}
				{label}
				size="sm"
				class={cn('absolute top-4 right-4 text-muted', className)}
				data-slot="dialog-close"
			>
				<MingcuteCloseLine aria-hidden="true" />
			</IconButton>
		{/snippet}
	</Dialog.CloseTrigger>
{/if}
