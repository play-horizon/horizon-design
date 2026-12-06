<!--
@component
A button that closes the `Popover` it is in: its visible content (`children`), or, without
children, a close icon at the popover's top right, a small `IconButton` named by `label`, which is
then also its tooltip. A popover given `closeLabel` has that close icon already.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Popover } from '@ark-ui/svelte';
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
				/** Unset: a close icon at the popover's top right. */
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
		/** Other props of Ark's `Popover.CloseTrigger`. */
		[key: string]: unknown;
	} = $props();

	// The icon form's own id, which its tooltip finds it by: Ark gives every close button of the
	// popover the same id, which the popover's own close button may have too.
	const id = $props.id();
</script>

{#if children}
	<Popover.CloseTrigger {...rest}>
		{#snippet asChild(props)}
			<!-- Ark names the button "close", in English; its visible content names it instead. -->
			<button
				{...props()}
				aria-label={undefined}
				class={cn('rounded-sm', focusRing.control, className)}
				data-slot="popover-close"
			>
				{@render children()}
			</button>
		{/snippet}
	</Popover.CloseTrigger>
{:else if label}
	<Popover.CloseTrigger {...rest}>
		{#snippet asChild(props)}
			<IconButton
				{...props()}
				{id}
				{label}
				size="sm"
				class={cn('absolute top-3 right-3 text-muted', className)}
				data-slot="popover-close"
			>
				<MingcuteCloseLine aria-hidden="true" />
			</IconButton>
		{/snippet}
	</Popover.CloseTrigger>
{/if}
