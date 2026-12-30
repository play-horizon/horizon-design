<!--
@component
A modal panel that slides in from one side of the window (Ark Dialog), rounded on its inner
edge; `closeLabel` names its close button (a small `IconButton`), which shows it as a tooltip too;
`frosted` for a translucent surface. The trigger is a button holding the `trigger` snippet, styled
by `triggerClass`, or an icon alone (`triggerIcon`) named by `triggerLabel`, its accessible name
and its tooltip. The title and description name and describe the panel (without a title, `label`
names it), and the footer is a band on the surface colour. As it opens, it focuses the element
marked `autofocus`, else its first field, else the panel (never the close button). `open` binds
whether it is open; without it, Ark's `defaultOpen` sets the first state. `Drawer` is the panel
that is swiped away.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { Dialog, type DialogOpenChangeDetails } from '@ark-ui/svelte';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { cn } from '#lib/utils.js';
	import { firstFieldOrContent } from '#lib/focus/initial-focus.js';
	import { followsApp } from '#lib/overlay/open.js';
	import { overlayFooterClass } from '#lib/overlay/footer.js';
	import OverlayTrigger from '#lib/overlay/OverlayTrigger.svelte';
	import type { OverlayTriggerContent } from '#lib/overlay/trigger.js';
	import type { OverlayClose } from '#lib/overlay/close.js';
	import IconButton from '../icon-button/IconButton.svelte';
	import MingcuteCloseLine from '~icons/mingcute/close-line';

	type Side = 'top' | 'bottom' | 'left' | 'right';

	/** What names the panel: its title, or `label` when it has none. */
	type Naming =
		| {
				/** The panel's title, which names it. */
				title: string;
				label?: undefined;
		  }
		| {
				title?: undefined;
				/** The panel's accessible name, translated, when it has no title. */
				label: string;
		  };

	let {
		trigger,
		triggerIcon,
		triggerLabel,
		triggerClass = '',
		title,
		label,
		description,
		children,
		footer,
		side = 'right',
		showClose = true,
		closeLabel,
		frosted = false,
		class: className = '',
		open = $bindable(),
		onOpenChange,
		ids: appIds,
		...rest
	}: Naming &
		OverlayTriggerContent &
		OverlayClose & {
			/** Classes of the trigger button, such as `buttonVariants(...)`. */
			triggerClass?: string;
			/** A line under the title, which describes the panel. */
			description?: string;
			/** The panel's content, which scrolls. */
			children?: Snippet;
			/** Buttons at the bottom of the panel. */
			footer?: Snippet;
			/** The side of the window the panel slides in from. */
			side?: Side;
			/** A translucent, blurred surface: for overlays above busy content only. */
			frosted?: boolean;
			/** Classes added to the panel. */
			class?: string;
			/** Whether the panel is open (bindable); unset, Ark's `defaultOpen` gives the first state. */
			open?: boolean;
			/** Called when the panel opens or closes, after `open` is updated. */
			onOpenChange?: (details: DialogOpenChangeDetails) => void;
			/** Ark's `ids`, merged with the ids the kit gives the trigger and the content, which win. */
			ids?: ComponentProps<typeof Dialog.Root>['ids'];
			/**
			 * Other props of Ark's `Dialog.Root`, such as `initialFocusEl` to focus another element.
			 * `lazyMount` is on unless set to `false`: the panel is created as it first opens, not with
			 * the page.
			 */
			[key: string]: unknown;
		} = $props();

	const sides: Record<Side, string> = {
		top: 'inset-x-0 top-0 border-b data-[state=open]:animate-sheet-enter-top data-[state=closed]:animate-sheet-exit-top max-h-[calc(80vh-var(--overlay-inset-top)-var(--overlay-inset-bottom))] w-full rounded-b-xl',
		bottom:
			'inset-x-0 bottom-0 border-t data-[state=open]:animate-sheet-enter-bottom data-[state=closed]:animate-sheet-exit-bottom max-h-[calc(80vh-var(--overlay-inset-top)-var(--overlay-inset-bottom))] w-full rounded-t-xl',
		left: 'inset-y-0 left-0 border-r data-[state=open]:animate-sheet-enter-left data-[state=closed]:animate-sheet-exit-left h-full w-full max-w-sm rounded-r-xl',
		right:
			'inset-y-0 right-0 border-l data-[state=open]:animate-sheet-enter-right data-[state=closed]:animate-sheet-exit-right h-full w-full max-w-sm rounded-l-xl'
	};

	// The trigger's id, shared by Ark's dialog and the trigger's tooltip, which both find it by id,
	// and the panel's, where the first focus is looked for.
	const componentId = $props.id();
	const triggerId = `${componentId}-trigger`;
	const contentId = `${componentId}-content`;
	const environment = useEnvironmentContext();
</script>

<Dialog.Root
	ids={{ ...appIds, trigger: triggerId, content: contentId }}
	initialFocusEl={firstFieldOrContent(contentId, () => environment().getDocument())}
	aria-label={title ? undefined : label}
	bind:open={() => open, followsApp}
	onOpenChange={(details) => {
		open = details.open;
		onOpenChange?.(details);
	}}
	lazyMount
	{...rest}
>
	<OverlayTrigger
		part={Dialog.Trigger}
		{triggerId}
		class={triggerClass}
		dataSlot="sheet-trigger"
		{trigger}
		{triggerIcon}
		{triggerLabel}
	/>
	<OverlayPortal>
		<Dialog.Backdrop
			class="fixed inset-0 z-60 bg-scrim data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
		/>
		<Dialog.Positioner class="fixed overlay-inset z-70 overflow-hidden">
			<Dialog.Content
				class={cn(
					'absolute flex flex-col overflow-clip border-border-strong shadow-lg inset-shadow-highlight outline-none',
					sides[side],
					frosted ? 'frosted' : 'bg-raised',
					className
				)}
				data-slot="sheet-content"
			>
				<!-- The close button is centred on the title's first line: the header's 24 px padding plus
				     half the title's 24.6 px line, less half the 26 px button. -->
				{#if showClose && closeLabel !== undefined}
					<Dialog.CloseTrigger>
						{#snippet asChild(props)}
							<IconButton
								{...props()}
								label={closeLabel}
								size="sm"
								class="absolute top-5.75 right-5.75 text-muted"
								data-slot="sheet-close"
							>
								<MingcuteCloseLine aria-hidden="true" />
							</IconButton>
						{/snippet}
					</Dialog.CloseTrigger>
				{/if}
				{#if title || description}
					<div
						class={cn('flex flex-col space-y-1.5 p-6 pb-0', showClose && 'pr-14')}
						data-slot="sheet-header"
					>
						{#if title}
							<Dialog.Title class="text-[1.0625rem] font-bold" data-slot="sheet-title">
								{title}
							</Dialog.Title>
						{/if}
						{#if description}
							<Dialog.Description class="text-sm text-muted" data-slot="sheet-description">
								{description}
							</Dialog.Description>
						{/if}
					</div>
				{/if}
				{#if children}
					<div class="flex-1 overflow-auto p-6" data-slot="sheet-body">
						{@render children()}
					</div>
				{/if}
				{#if footer}
					<div class={cn(overlayFooterClass, 'px-6')} data-slot="sheet-footer">
						{@render footer()}
					</div>
				{/if}
			</Dialog.Content>
		</Dialog.Positioner>
	</OverlayPortal>
</Dialog.Root>
