<!--
@component
The next-page button of a `Pagination`, a 30 px square holding an arrow icon. `label`,
required, the pagination's `nextTriggerLabel`, is its accessible name and its tooltip. On the
last page it is off (`aria-disabled`, dimmed) but stays focusable: the focus stays on it once it
reaches the last page, and its tooltip still names it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Pagination, usePaginationContext } from '@ark-ui/svelte';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { withFocusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { iconButtonVariants } from '../button/button-variants';
	import Tooltip from '../tooltip/Tooltip.svelte';

	let {
		class: className = '',
		label,
		children,
		...rest
	}: {
		/** Classes added to the button. */
		class?: string;
		/** The button's accessible name and tooltip, translated: the pagination's `nextTriggerLabel`. */
		label: string;
		/** The button's icon, such as an arrow (with `aria-hidden`). */
		children?: Snippet;
		/** Other props of Ark's `Pagination.NextTrigger`. */
		[key: string]: unknown;
	} = $props();

	const api = usePaginationContext();
	// Ark's own condition for disabling it.
	const onLastPage = $derived(api().page >= api().totalPages);
</script>

{#snippet button(tooltipProps: HTMLAttributes<HTMLElement>)}
	<Pagination.NextTrigger
		{...withFocusableDisabled(mergeProps(tooltipProps, rest), onLastPage)}
		aria-label={label}
		class={iconButtonVariants({ disabled: onLastPage, className })}
		data-slot="pagination-next-trigger"
	>
		{@render children?.()}
	</Pagination.NextTrigger>
{/snippet}

<Tooltip content={label} trigger={button} />
