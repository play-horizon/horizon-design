<!--
@component
A guided tour of the interface, step by step (Ark Tour): each step's title, description, progress
and action buttons, over a scrim with the step's target spotlit. The app passes the steps and their
action labels translated, `closeLabel` for the close button (a small `IconButton`: its tooltip and
its accessible name) and `progressText` for the progress line; each action button is named by its
label. The step is drawn on the raised surface of the other overlays, with the kit's buttons. Every
other prop of Ark's `useTour` (`onStatusChange`, `onStepChange`, `closeOnInteractOutside`,
`keyboardNavigation`…) configures the tour. As it opens, it focuses its step (never the close
button).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { Tour, useTour, type TourStepDetails, type UseTourProps } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import type { OverlayClose } from '#lib/overlay/close.js';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { firstFieldOrContent } from '#lib/focus/initial-focus.js';
	import MingcuteCloseLine from '~icons/mingcute/close-line';
	import MingcuteLeftLine from '~icons/mingcute/left-line';
	import MingcuteRightLine from '~icons/mingcute/right-line';
	import IconButton from '../icon-button/IconButton.svelte';
	import { buttonVariants } from '../button/button-variants';

	let {
		steps = [],
		trigger,
		showProgress = true,
		showClose = true,
		closeLabel,
		progressText,
		lazyMount = true,
		unmountOnExit = true,
		...tourProps
	}: Omit<UseTourProps, 'steps' | 'translations'> &
		OverlayClose & {
			/** The steps, in order, with their texts and action labels translated. */
			steps?: TourStepDetails[];
			/** What starts the tour, such as a button; it receives the function that starts it. */
			trigger?: Snippet<[start: () => void]>;
			/** Shows the progress line, such as "2 of 3". */
			showProgress?: boolean;
			/** The progress line, translated, from the current step's index (from 0) and the count. */
			progressText: (details: Tour.ProgressTextDetails) => string;
			/** Renders the tour only once it first opens. */
			lazyMount?: boolean;
			/** Removes the tour from the page once it closes. */
			unmountOnExit?: boolean;
		} = $props();

	const tour = useTour(() => ({
		...tourProps,
		steps,
		translations: { close: closeLabel, progressText }
	}));

	function handleStart() {
		tour().start();
	}

	const open = $derived(tour().open);

	/**
	 * Focuses the step's field marked `autofocus`, else its first field, else the step itself, as it
	 * opens: Ark has no option for it, and its focus trap would focus the close button, the step's
	 * first focusable element, but keeps the focus already inside the step.
	 */
	const focusFirst: Attachment<HTMLElement> = (content) => {
		if (!open) return;
		firstFieldOrContent(content.id, () => content.ownerDocument)()?.focus({ preventScroll: true });
	};

	/**
	 * Moves the focus to the step when the focused action button leaves with its step, such as Next
	 * replaced by Finish: Ark's focus trap would put it on the close button. The browser blurs the
	 * button as it removes it, while it is still in the page: the check waits for the removal.
	 */
	const focusStepOnLeave: Attachment<HTMLElement> = (button) => {
		const step = button.closest<HTMLElement>('[data-slot=tour-content]');
		const onBlur = () =>
			queueMicrotask(() => {
				if (!button.isConnected && step?.isConnected) step.focus({ preventScroll: true });
			});
		button.addEventListener('blur', onBlur);
		return () => button.removeEventListener('blur', onBlur);
	};
</script>

<Tour.Root {lazyMount} {tour} {unmountOnExit}>
	{#if trigger}
		{@render trigger(handleStart)}
	{/if}
	<OverlayPortal>
		<Tour.Backdrop
			class="fixed inset-0 z-90 bg-scrim data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
			data-slot="tour-overlay"
		/>
		<!-- A tooltip step's positioner gets Ark's inline `z-index: var(--z-index)`, which stays
		     unset: the important z-index keeps the step above the backdrop. -->
		<Tour.Positioner
			class="z-90! flex items-center justify-center data-[type=dialog]:fixed data-[type=dialog]:overlay-inset data-[type=tooltip]:absolute"
			data-slot="tour-positioner"
		>
			<Tour.Content
				{@attach focusFirst}
				class={cn(
					'relative z-90 flex w-full max-w-md flex-col gap-4 rounded-xl border border-border-strong bg-raised shadow-lg inset-shadow-highlight outline-none',
					'data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in'
				)}
				data-slot="tour-content"
			>
				<!-- The close button is centred on the title's first line: the header's 24 px padding plus
				     half the title's 17.9 px line, less half the 26 px button. -->
				{#if showClose && closeLabel !== undefined}
					<Tour.CloseTrigger>
						{#snippet asChild(props)}
							<IconButton
								{...props()}
								label={closeLabel}
								size="sm"
								class="absolute top-5 right-5 text-muted"
								data-slot="tour-close-trigger"
							>
								<MingcuteCloseLine aria-hidden="true" />
							</IconButton>
						{/snippet}
					</Tour.CloseTrigger>
				{/if}

				<Tour.Context>
					{#snippet render(context)}
						{@const api = context()}
						<div
							class={cn('flex flex-col gap-1.5 px-6 pt-6', showClose && 'pr-14')}
							data-slot="tour-header"
						>
							<Tour.Title class="text-base leading-snug font-semibold" data-slot="tour-title">
								{api.step?.title}
							</Tour.Title>
							<Tour.Description class="text-sm text-muted" data-slot="tour-description">
								{api.step?.description}
							</Tour.Description>
						</div>
						<div class="px-6" data-slot="tour-body">
							{#if showProgress}
								<Tour.ProgressText class="text-sm text-muted" data-slot="tour-progress-text" />
							{/if}
						</div>
						{#if (api.step?.actions ?? []).length > 0}
							<div
								class="flex items-center justify-between gap-2 px-6 pt-2 pb-6"
								data-slot="tour-footer"
							>
								<div class="flex flex-wrap gap-2" data-slot="tour-actions">
									{#each api.step?.actions ?? [] as action (action.label)}
										<Tour.ActionTrigger
											{@attach focusStepOnLeave}
											{action}
											aria-label={action.label}
											class={buttonVariants({
												variant:
													action.action === 'dismiss' || action.action === 'prev'
														? 'default'
														: 'primary'
											})}
											data-slot="tour-action-trigger"
										>
											{#if action.action === 'prev'}
												<MingcuteLeftLine aria-hidden="true" />
											{/if}
											{action.label}
											{#if action.action === 'next'}
												<MingcuteRightLine aria-hidden="true" />
											{/if}
										</Tour.ActionTrigger>
									{/each}
								</div>
							</div>
						{/if}
					{/snippet}
				</Tour.Context>
			</Tour.Content>
		</Tour.Positioner>
		<Tour.Spotlight class="z-90 border-2 border-primary-strong" data-slot="tour-spotlight" />
	</OverlayPortal>
</Tour.Root>
