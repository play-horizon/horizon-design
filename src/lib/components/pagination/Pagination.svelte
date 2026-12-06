<!--
@component
Page links with previous and next (Ark Pagination), each a medium control (30 px high). `page`
binds the current page; without it, Ark's `defaultPage` sets the first one. Ark's `translations`
name its controls (`rootLabel`, `prevTriggerLabel`, `nextTriggerLabel`, `itemLabel`); the previous
and next arrows show their names as tooltips too. Below the `sm` breakpoint, too narrow for the
page links, the built-in controls show `compactText` between the arrows instead, such as "Page 3
of 12".

`children` replaces the built-in controls with the app's own (and `compactText` with them),
composed from the parts:
`PaginationPreviousTrigger`, `PaginationNextTrigger`, `PaginationItem` (one page link),
`PaginationEllipsis`, and `PaginationContext`, whose `render` snippet reads the state (`page`,
`totalPages`, `pages`) to draw them.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		Pagination,
		type PaginationRootProps,
		type PaginationPageChangeDetails
	} from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import MingcuteLeftLine from '~icons/mingcute/left-line';
	import MingcuteRightLine from '~icons/mingcute/right-line';
	import PaginationEllipsis from './PaginationEllipsis.svelte';
	import PaginationItem from './PaginationItem.svelte';
	import PaginationNextTrigger from './PaginationNextTrigger.svelte';
	import PaginationPreviousTrigger from './PaginationPreviousTrigger.svelte';

	/** The controls: the built-in ones, with their compact text, or the app's own. */
	type Controls =
		| {
				/**
				 * The text shown between the arrows below the `sm` breakpoint, in place of the page
				 * links, translated, such as `Page ${page} of ${totalPages}`.
				 */
				compactText: (details: { page: number; totalPages: number }) => string;
				children?: never;
		  }
		| {
				compactText?: never;
				/** Controls composed from the parts, in place of the built-in ones. */
				children: Snippet;
		  };

	let {
		class: className = '',
		count,
		pageSize = 10,
		siblingCount = 1,
		page = $bindable(),
		onPageChange,
		translations,
		compactText,
		children,
		...rest
	}: Controls & {
		/** Classes added to the row of links. */
		class?: string;
		/** How many items there are in all, across every page. */
		count: number;
		/** How many items one page holds. */
		pageSize?: number;
		/** How many page links show on each side of the current one. */
		siblingCount?: number;
		/** The current page, from 1. */
		page?: number;
		/** Called on every change of page, after `page` is updated. */
		onPageChange?: (details: PaginationPageChangeDetails) => void;
		/** Names of the navigation (`rootLabel`), the previous and next buttons and each page link (`itemLabel`). */
		translations: Required<
			Pick<
				NonNullable<PaginationRootProps['translations']>,
				'rootLabel' | 'prevTriggerLabel' | 'nextTriggerLabel' | 'itemLabel'
			>
		> &
			NonNullable<PaginationRootProps['translations']>;
		/** Other props of Ark's `Pagination.Root`. */
		[key: string]: unknown;
	} = $props();
</script>

<Pagination.Root
	{translations}
	{count}
	{pageSize}
	{siblingCount}
	{page}
	onPageChange={(details) => {
		page = details.page;
		onPageChange?.(details);
	}}
	class={cn('flex items-center gap-1', className)}
	data-slot="pagination"
	{...rest}
>
	{#if children}
		{@render children()}
	{:else}
		<Pagination.Context>
			{#snippet render(api)}
				<PaginationPreviousTrigger class="text-muted" label={translations.prevTriggerLabel}>
					<MingcuteLeftLine class="size-4" aria-hidden="true" />
				</PaginationPreviousTrigger>

				<!-- Polite, so a phone's screen reader, which has no page links to read, hears the new
				     page after an arrow; hidden from the `sm` breakpoint, where it says nothing. -->
				<span
					class="px-2 text-sm whitespace-nowrap text-muted tabular-nums sm:hidden"
					aria-live="polite"
					data-slot="pagination-compact-text"
				>
					{compactText?.({ page: api().page, totalPages: api().totalPages })}
				</span>

				{#each api().pages as item, index (item.type === 'page' ? item.value : `ellipsis-${index}`)}
					{#if item.type === 'page'}
						<PaginationItem value={item.value} class="max-sm:hidden">{item.value}</PaginationItem>
					{:else}
						<PaginationEllipsis {index} class="max-sm:hidden" />
					{/if}
				{/each}

				<PaginationNextTrigger class="text-muted" label={translations.nextTriggerLabel}>
					<MingcuteRightLine class="size-4" aria-hidden="true" />
				</PaginationNextTrigger>
			{/snippet}
		</Pagination.Context>
	{/if}
</Pagination.Root>
