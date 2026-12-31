<!--
@component
A dropdown menu opened by its trigger (Ark Menu); `frosted` for a translucent surface. The trigger
shows `trigger`, or an icon alone (`triggerIcon`) named by `triggerLabel`, its accessible name and
its tooltip. The menu zooms in from its trigger and stays within the window, scrolling when its
items don't fit. Closed with the pointer, it gives the focus back to its trigger without a focus
ring; closed with the keyboard, with one.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { Menu, type MenuOpenChangeDetails } from '@ark-ui/svelte';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { QuietFocusReturn } from '#lib/focus/quiet-focus-return.js';
	import OverlayTrigger from '#lib/overlay/OverlayTrigger.svelte';
	import type { OverlayTriggerContent } from '#lib/overlay/trigger.js';
	import { overlayPositioning, type OverlayPositioning } from '#lib/overlay/positioning.js';
	import { menuContentClass } from './menu-content';

	let {
		trigger,
		triggerIcon,
		triggerLabel,
		triggerClass = '',
		children,
		contentClass = '',
		frosted = false,
		open = $bindable(),
		onOpenChange,
		ids: appIds,
		positioning,
		...rest
	}: OverlayTriggerContent & {
		/** Classes of the trigger button, such as `buttonVariants(…)`. */
		triggerClass?: string;
		/** The menu's items: `MenuItem`, `MenuGroup` and `MenuSeparator`. */
		children?: Snippet;
		/** Classes merged onto the menu's surface. */
		contentClass?: string;
		/** A translucent, blurred surface: for overlays above busy content only. */
		frosted?: boolean;
		/** Whether the menu is open (bindable); unset, Ark's `defaultOpen` gives the first state. */
		open?: boolean;
		/** Called with the new state when the menu opens or closes. */
		onOpenChange?: (details: MenuOpenChangeDetails) => void;
		/** Ark's `ids`, merged with the ids the kit gives the buttons it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof Menu.Root>['ids'];
		/**
		 * Ark's positioning options, over the kit's; the overlay stays clear of the edges the app
		 * reserves (`--overlay-inset-top` and the other three) whatever they are.
		 */
		positioning?: OverlayPositioning;
		/**
		 * Other props of Ark's `Menu.Root`, such as `onSelect`. `lazyMount` is on
		 * unless set to `false`: the items are created as the menu first opens, not with the page.
		 */
		[key: string]: unknown;
	} = $props();

	// The tooltip and the menu share the trigger, so both must know it by the same id.
	const triggerId = $props.id();

	const environment = useEnvironmentContext();
	const focusReturn = new QuietFocusReturn();
	$effect(() => focusReturn.listen(environment().getDocument()));
</script>

<Menu.Root
	ids={{ ...appIds, trigger: triggerId }}
	{open}
	onOpenChange={(details) => {
		open = details.open;
		if (!details.open) focusReturn.arm();
		onOpenChange?.(details);
	}}
	lazyMount
	positioning={overlayPositioning(positioning, () => environment().getDocument())}
	{...rest}
>
	<OverlayTrigger
		part={Menu.Trigger}
		{triggerId}
		class={triggerClass}
		dataSlot="menu-trigger"
		{trigger}
		{triggerIcon}
		{triggerLabel}
	/>
	<OverlayPortal>
		<Menu.Positioner>
			<Menu.Content
				class={menuContentClass(frosted, contentClass)}
				data-keyboard-modality={focusReturn.keyboard || undefined}
				onpointermove={focusReturn.onpointermove}
				data-slot="menu-content"
			>
				{@render children?.()}
			</Menu.Content>
		</Menu.Positioner>
	</OverlayPortal>
</Menu.Root>
