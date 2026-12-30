<!--
@component
A modal dialog (Ark Dialog): a title, a description, the content and a footer, on the raised
surface over a scrim; `closeLabel` names its close button (a small `IconButton`) and is its
tooltip; `frosted` for a translucent surface. Without a `title`, `label` names it. Its trigger
shows `trigger`, or an icon (`triggerIcon`) named by `triggerLabel`, its tooltip too. As it opens,
it focuses the element marked `autofocus`, else its first field, else its content (never the close
button). The footer, a band on the surface colour, wraps its buttons when they don't fit.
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

	/** What names the dialog: its title, or `label` when it has none. */
	type Naming =
		| {
				/** The dialog's heading, which names it for assistive technology. */
				title: string;
				label?: undefined;
		  }
		| {
				title?: undefined;
				/** The dialog's accessible name, translated, when it has no title. */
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
			/** Classes of the trigger button, such as `buttonVariants(…)`. */
			triggerClass?: string;
			/** A line under the title, which describes the dialog for assistive technology. */
			description?: string;
			/** The dialog's body. */
			children?: Snippet;
			/** The footer under the body, such as Cancel and a confirm button. */
			footer?: Snippet;
			/** A translucent, blurred surface: for overlays above busy content only. */
			frosted?: boolean;
			/** Classes merged onto the dialog's surface. */
			class?: string;
			/** Whether the dialog is open (bindable); unset, Ark's `defaultOpen` gives the first state. */
			open?: boolean;
			/** Called with the new state when the dialog opens or closes. */
			onOpenChange?: (details: DialogOpenChangeDetails) => void;
			/** Ark's `ids`, merged with the ids the kit gives the trigger and the content, which win. */
			ids?: ComponentProps<typeof Dialog.Root>['ids'];
			/**
			 * Other props of Ark's `Dialog.Root`, such as `onExitComplete`, or `initialFocusEl` to focus
			 * another element first. `lazyMount` is on unless set to `false`: the dialog is created as it
			 * first opens, not with the page.
			 */
			[key: string]: unknown;
		} = $props();

	// The trigger's id, shared by Ark's dialog and the trigger's tooltip, which both find it by id,
	// and the content's, where the first focus is looked for.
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
		dataSlot="dialog-trigger"
		{trigger}
		{triggerIcon}
		{triggerLabel}
	/>
	<OverlayPortal>
		<Dialog.Backdrop
			class="fixed inset-0 z-60 bg-scrim data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
		/>
		<Dialog.Positioner class="fixed overlay-inset z-70 flex items-center justify-center p-4">
			<Dialog.Content
				class={cn(
					'relative flex max-h-[calc(92vh-var(--overlay-inset-top)-var(--overlay-inset-bottom))] w-full max-w-lg min-w-0 flex-col overflow-clip rounded-xl border border-border-strong shadow-lg inset-shadow-highlight outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
					frosted ? 'frosted' : 'bg-raised',
					className
				)}
				data-slot="dialog-content"
			>
				<!-- The close button is centred on the title's first line: the header's 16 px padding plus
				     half the title's 24.6 px line, less half the 26 px button. -->
				{#if showClose && closeLabel !== undefined}
					<Dialog.CloseTrigger>
						{#snippet asChild(props)}
							<IconButton
								{...props()}
								label={closeLabel}
								size="sm"
								class="absolute top-4 right-4 text-muted"
								data-slot="dialog-close"
							>
								<MingcuteCloseLine aria-hidden="true" />
							</IconButton>
						{/snippet}
					</Dialog.CloseTrigger>
				{/if}
				{#if title || description}
					<div class="flex flex-col gap-1 px-4.5 pt-4 pr-12 pb-3" data-slot="dialog-header">
						{#if title}
							<Dialog.Title class="text-[1.0625rem] font-bold" data-slot="dialog-title">
								{title}
							</Dialog.Title>
						{/if}
						{#if description}
							<Dialog.Description class="text-sm text-muted" data-slot="dialog-description">
								{description}
							</Dialog.Description>
						{/if}
					</div>
				{/if}
				{#if children}
					<div class="min-h-0 overflow-auto px-4.5 pb-4" data-slot="dialog-body">
						{@render children()}
					</div>
				{/if}
				{#if footer}
					<div class={cn(overlayFooterClass, 'px-4.5')} data-slot="dialog-footer">
						{@render footer()}
					</div>
				{/if}
			</Dialog.Content>
		</Dialog.Positioner>
	</OverlayPortal>
</Dialog.Root>
