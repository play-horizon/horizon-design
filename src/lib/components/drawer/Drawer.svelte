<!--
@component
The touch panel: it slides in from the end edge of the window (Ark Drawer) and is swiped back
toward that edge to dismiss it; rounded on its inner edge as a `Sheet` is (the panel for the other
sides, and for a pointer). A title, content and a footer band on the surface colour; `title` names
it and `closeLabel` names its close button (a small `IconButton`) and is its tooltip. Its trigger
shows `trigger`, or an icon (`triggerIcon`) named by `triggerLabel`, its tooltip too. As it opens,
it focuses the element marked `autofocus`, else its first field, else the panel (never the close
button).
-->
<script lang="ts">
	import { tick, type ComponentProps, type Snippet } from 'svelte';
	import { Drawer, type DrawerOpenChangeDetails } from '@ark-ui/svelte';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { cn } from '#lib/utils.js';
	import { firstFieldOrContent } from '#lib/focus/initial-focus.js';
	import { overlayFooterClass } from '#lib/overlay/footer.js';
	import { followsApp } from '#lib/overlay/open.js';
	import OverlayTrigger from '#lib/overlay/OverlayTrigger.svelte';
	import type { OverlayTriggerContent } from '#lib/overlay/trigger.js';
	import type { OverlayClose } from '#lib/overlay/close.js';
	import IconButton from '../icon-button/IconButton.svelte';
	import MingcuteCloseLine from '~icons/mingcute/close-line';

	let {
		trigger,
		triggerIcon,
		triggerLabel,
		triggerClass = '',
		title,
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
	}: OverlayTriggerContent &
		OverlayClose & {
			/** Classes of the trigger button, such as `buttonVariants(…)`. */
			triggerClass?: string;
			/** The drawer's heading, which names it for assistive technology. */
			title: string;
			/** A line under the title, which describes the drawer for assistive technology. */
			description?: string;
			/** The drawer's body. */
			children?: Snippet;
			/** The footer under the body, such as Save. */
			footer?: Snippet;
			/** A translucent, blurred surface: for overlays above busy content only. */
			frosted?: boolean;
			/** Classes merged onto the drawer's panel. */
			class?: string;
			/** Whether the drawer is open (bindable); unset, Ark's `defaultOpen` gives the first state. */
			open?: boolean;
			/** Called with the new state when the drawer opens or closes. */
			onOpenChange?: (details: DrawerOpenChangeDetails) => void;
			/** Ark's `ids`, merged with the ids the kit gives the trigger and the content, which win. */
			ids?: ComponentProps<typeof Drawer.Root>['ids'];
			/**
			 * Other props of Ark's `Drawer.Root`, such as `onExitComplete`, or `initialFocusEl` to focus
			 * another element first. `lazyMount` is on unless set to `false`: the panel is created as it
			 * first opens, not with the page.
			 */
			[key: string]: unknown;
		} = $props();

	// The trigger's id, shared by Ark's drawer and the trigger's tooltip, which both find it by id,
	// and the panel's, where the first focus is looked for.
	const componentId = $props.id();
	const triggerId = `${componentId}-trigger`;
	const contentId = `${componentId}-content`;
	const environment = useEnvironmentContext();

	/**
	 * Brings the drawer back where it was before the swipe the app refused to close it for. Ark leaves
	 * it where the swipe ended, and has no call for this; it does it for a swipe the browser
	 * interrupts, which is what the panel is told.
	 */
	async function undoSwipe() {
		// Once Ark is done with the end of the swipe.
		await tick();
		environment()
			.getDocument()
			.getElementById(contentId)
			?.dispatchEvent(new PointerEvent('lostpointercapture'));
	}
</script>

<Drawer.Root
	ids={{ ...appIds, trigger: triggerId, content: contentId }}
	initialFocusEl={firstFieldOrContent(contentId, () => environment().getDocument())}
	swipeDirection="end"
	bind:open={() => open, followsApp}
	onOpenChange={(details) => {
		// Ark tells of a closing again once the drawer has slid out.
		if (details.open === open) return;
		open = details.open;
		onOpenChange?.(details);
		if (open && !details.open) void undoSwipe();
	}}
	lazyMount
	{...rest}
>
	<OverlayTrigger
		part={Drawer.Trigger}
		{triggerId}
		class={triggerClass}
		dataSlot="drawer-trigger"
		{trigger}
		{triggerIcon}
		{triggerLabel}
	/>
	<OverlayPortal>
		<Drawer.Backdrop
			class="fixed inset-0 z-60 bg-scrim data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
		/>
		<Drawer.Positioner class="fixed overlay-inset z-70 flex justify-end overflow-hidden">
			<Drawer.Content
				class={cn(
					'relative flex h-full w-full max-w-sm min-w-0 flex-col overflow-clip rounded-l-xl border-l border-border-strong shadow-lg inset-shadow-highlight outline-none data-[state=closed]:animate-sheet-exit-right data-[state=open]:animate-sheet-enter-right',
					frosted ? 'frosted' : 'bg-raised',
					className
				)}
				data-slot="drawer-content"
			>
				<!-- The close button is centred on the title's first line: the header's 24 px padding plus
				     half the title's 24.6 px line, less half the 26 px button. -->
				{#if showClose && closeLabel !== undefined}
					<Drawer.CloseTrigger>
						{#snippet asChild(props)}
							<IconButton
								{...props()}
								label={closeLabel}
								size="sm"
								class="absolute top-5.75 right-5.75 text-muted"
								data-slot="drawer-close"
							>
								<MingcuteCloseLine aria-hidden="true" />
							</IconButton>
						{/snippet}
					</Drawer.CloseTrigger>
				{/if}
				<div
					class={cn('flex flex-col space-y-1.5 p-6 pb-0', showClose && 'pr-14')}
					data-slot="drawer-header"
				>
					<Drawer.Title class="text-[1.0625rem] font-bold" data-slot="drawer-title">
						{title}
					</Drawer.Title>
					{#if description}
						<Drawer.Description class="text-sm text-muted" data-slot="drawer-description">
							{description}
						</Drawer.Description>
					{/if}
				</div>
				{#if children}
					<div class="flex-1 overflow-auto p-6" data-slot="drawer-body">
						{@render children()}
					</div>
				{/if}
				{#if footer}
					<div class={cn(overlayFooterClass, 'px-6')} data-slot="drawer-footer">
						{@render footer()}
					</div>
				{/if}
			</Drawer.Content>
		</Drawer.Positioner>
	</OverlayPortal>
</Drawer.Root>
