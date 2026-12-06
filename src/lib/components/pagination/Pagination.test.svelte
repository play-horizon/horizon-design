<!--
@component
Test fixture of `Pagination.test.ts`: a `Pagination` whose `children` compose the parts into a
compact "page of pages" control between previous and next; `onPreviousCapture` is the previous
arrow's capture-phase click handler.
-->
<script lang="ts">
	import Pagination from './Pagination.svelte';
	import PaginationContext from './PaginationContext.svelte';
	import PaginationNextTrigger from './PaginationNextTrigger.svelte';
	import PaginationPreviousTrigger from './PaginationPreviousTrigger.svelte';

	let { onPreviousCapture }: { onPreviousCapture?: (event: MouseEvent) => void } = $props();

	const translations = {
		rootLabel: 'Pages',
		prevTriggerLabel: 'Previous page',
		nextTriggerLabel: 'Next page',
		itemLabel: ({ page }: { page: number }) => `Page ${page}`
	};
</script>

<Pagination count={30} pageSize={10} {translations}>
	<PaginationPreviousTrigger
		label={translations.prevTriggerLabel}
		onclickcapture={onPreviousCapture}
	>
		<svg aria-hidden="true"></svg>
	</PaginationPreviousTrigger>
	<PaginationContext>
		{#snippet render(api)}
			<span data-testid="position">{api().page} of {api().totalPages}</span>
		{/snippet}
	</PaginationContext>
	<PaginationNextTrigger label={translations.nextTriggerLabel}>
		<svg aria-hidden="true"></svg>
	</PaginationNextTrigger>
</Pagination>
