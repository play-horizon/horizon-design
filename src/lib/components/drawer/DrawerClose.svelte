<!--
@component
A button that closes the `Drawer` it is in: its visible content (`children`), or, without
children, a close icon at the drawer's top right, a small `IconButton` named by `label`, which is
then also its tooltip.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Drawer } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { edgeCloseClass } from '#lib/overlay/edge-panel.js';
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
				/** Unset: a close icon at the drawer's top right. */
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
		/** Other props of Ark's `Drawer.CloseTrigger`. */
		[key: string]: unknown;
	} = $props();

	// The icon form's own id, which its tooltip finds it by: Ark gives every close button of the
	// drawer the same id, which the drawer's own close button may have too.
	const id = $props.id();
</script>

{#if children}
	<Drawer.CloseTrigger
		class={cn('rounded-sm text-muted transition-colors', focusRing.control, className)}
		data-slot="drawer-close"
		{...rest}
	>
		{@render children()}
	</Drawer.CloseTrigger>
{:else if label}
	<Drawer.CloseTrigger {...rest}>
		{#snippet asChild(props)}
			<IconButton
				{...props()}
				{id}
				{label}
				size="sm"
				class={cn(edgeCloseClass, className)}
				data-panel-close=""
				data-slot="drawer-close"
			>
				<MingcuteCloseLine aria-hidden="true" />
			</IconButton>
		{/snippet}
	</Drawer.CloseTrigger>
{/if}
