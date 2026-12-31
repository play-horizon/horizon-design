<!--
@component
A confirmation dialog for an action that needs an explicit yes: a title, a description, Cancel and
the confirming action, whose labels the app passes translated. Cancel takes the focus when it
opens, so Enter never confirms by accident; the confirming button calls `onAction` and closes it.
That button is red, for a destructive or irreversible action, unless `actionVariant` is `primary`.
Without a `title`, `label` names it. Its trigger shows `trigger`, or an icon (`triggerIcon`) named
by `triggerLabel`, its tooltip too. The buttons sit in the footer band, on the surface colour; they
wrap onto another line, and a long label onto more lines, so both stay inside a narrow window.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { Dialog, type DialogOpenChangeDetails } from '@ark-ui/svelte';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { cn } from '#lib/utils.js';
	import { followsApp } from '#lib/overlay/open.js';
	import { overlayFooterClass } from '#lib/overlay/footer.js';
	import OverlayTrigger from '#lib/overlay/OverlayTrigger.svelte';
	import type { OverlayTriggerContent } from '#lib/overlay/trigger.js';
	import { buttonVariants, type ButtonVariant } from '../button/button-variants';

	/** What names the dialog: its title, or `label` when it has none. */
	type Naming =
		| {
				/** The question the dialog asks, such as "Delete this game?", which names it. */
				title: string;
				label?: undefined;
		  }
		| {
				title?: undefined;
				/** The dialog's accessible name, translated, when it has no title. */
				label: string;
		  };

	// The buttons' text may wrap: a long action label stays inside a narrow dialog.
	const footerButton = 'h-auto min-h-control-md py-1 text-center whitespace-normal';

	let {
		trigger,
		triggerIcon,
		triggerLabel,
		triggerClass = '',
		title,
		label,
		description,
		cancelLabel,
		actionLabel,
		actionVariant = 'danger-solid',
		onAction,
		frosted = false,
		cancelClass = '',
		actionClass = '',
		open = $bindable(),
		onOpenChange,
		children,
		ids: appIds,
		...rest
	}: Naming &
		OverlayTriggerContent & {
			/** Classes of the trigger button, such as `buttonVariants(…)`. */
			triggerClass?: string;
			/** What the action does, and that it can't be undone when it can't. */
			description?: string;
			/** The cancel button's text, such as "Cancel". */
			cancelLabel: string;
			/** The confirming button's text, which names the action, such as "Delete game". */
			actionLabel: string;
			/**
			 * The confirming button's look: `danger-solid` (the default) for a destructive or
			 * irreversible action, `primary` for one that destroys nothing, such as giving an access.
			 */
			actionVariant?: Extract<ButtonVariant, 'danger-solid' | 'primary'>;
			/** Called when the action is confirmed, just before the dialog closes. */
			onAction: () => void;
			/** A translucent, blurred surface: for overlays above busy content only. */
			frosted?: boolean;
			/** Classes merged onto the cancel button. */
			cancelClass?: string;
			/** Classes merged onto the confirming button. */
			actionClass?: string;
			/** Whether the dialog is open (bindable); unset, Ark's `defaultOpen` gives the first state. */
			open?: boolean;
			/** Called with the new state when the dialog opens or closes. */
			onOpenChange?: (details: DialogOpenChangeDetails) => void;
			/** More content between the description and the buttons. */
			children?: Snippet;
			/** Ark's `ids`, merged with the id the kit gives the trigger, which wins. */
			ids?: ComponentProps<typeof Dialog.Root>['ids'];
			/**
			 * Other props of Ark's `Dialog.Root`. `lazyMount` is on unless set to `false`: the dialog is
			 * created as it first opens, not with the page.
			 */
			[key: string]: unknown;
		} = $props();

	// Named by `label` alone, without a description, it has no header to draw.
	const hasHeader = $derived(Boolean(title || description));

	// The trigger's id, shared by Ark's dialog and the trigger's tooltip, which both find it by id.
	const componentId = $props.id();
	const triggerId = `${componentId}-trigger`;
</script>

<Dialog.Root
	ids={{ ...appIds, trigger: triggerId }}
	role="alertdialog"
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
		dataSlot="alert-dialog-trigger"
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
					'relative w-full max-w-md overflow-hidden rounded-xl border border-border-strong shadow-lg inset-shadow-highlight data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
					frosted ? 'frosted' : 'bg-raised'
				)}
				data-slot="alert-dialog-content"
			>
				{#if hasHeader}
					<div class="flex flex-col gap-1 px-4.5 pt-4 pb-3" data-slot="alert-dialog-header">
						{#if title}
							<Dialog.Title class="text-[1.0625rem] font-bold" data-slot="alert-dialog-title">
								{title}
							</Dialog.Title>
						{/if}
						{#if description}
							<Dialog.Description class="text-sm text-muted" data-slot="alert-dialog-description">
								{description}
							</Dialog.Description>
						{/if}
					</div>
				{/if}
				{#if children}
					<div class={cn('px-4.5 pb-4', !hasHeader && 'pt-4')} data-slot="alert-dialog-body">
						{@render children()}
					</div>
				{/if}
				<div class={cn(overlayFooterClass, 'px-4.5')} data-slot="alert-dialog-footer">
					<Dialog.CloseTrigger
						class={cn(buttonVariants({ variant: 'default' }), footerButton, cancelClass)}
						data-slot="alert-dialog-cancel"
					>
						{cancelLabel}
					</Dialog.CloseTrigger>
					<Dialog.Context>
						{#snippet render(dialog)}
							<button
								type="button"
								class={cn(buttonVariants({ variant: actionVariant }), footerButton, actionClass)}
								data-slot="alert-dialog-action"
								onclick={() => {
									onAction();
									dialog().setOpen(false);
								}}
							>
								{actionLabel}
							</button>
						{/snippet}
					</Dialog.Context>
				</div>
			</Dialog.Content>
		</Dialog.Positioner>
	</OverlayPortal>
</Dialog.Root>
