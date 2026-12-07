<!--
@component
An app's navigation sidebar: a sunken column with an optional header (the brand), then the
navigation landmark (named by `label`), which holds both the navigation itself (`SidebarSection`
and `SidebarItem`), scrolling when it overflows, and the optional footer pinned beneath it (the
account's entries). `collapsed` narrows it to the items' icons: their text and the sections' labels
are clipped or visually hidden, and still read by assistive technology, and each item shows its
text as a tooltip; the header is told, so it can show the brand's mark alone. The items share one
tooltip (Ark Tooltip, with several triggers), so a long navigation costs one, not one per item.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { Tooltip, useTooltip } from '@ark-ui/svelte/tooltip';
	import { cn } from '#lib/utils.js';
	import TooltipContent from '../tooltip/TooltipContent.svelte';
	import {
		TriggerFocus,
		tooltipCloseDelay,
		tooltipOpenDelay,
		tooltipPositioning
	} from '../tooltip/tooltip-behaviour.svelte.js';
	import { setSidebarContext, type SidebarItemEntry } from './context';

	let {
		class: className = '',
		collapsed = false,
		label,
		header,
		footer,
		children,
		...rest
	}: {
		/** Classes added to the `<aside>`. */
		class?: string;
		/** Narrows the sidebar to its icons. */
		collapsed?: boolean;
		/** The navigation's accessible name, translated, such as "Main". */
		label: string;
		/**
		 * The top of the sidebar, such as the brand, told whether the sidebar is collapsed: a
		 * collapsed sidebar leaves it the width of an icon.
		 */
		header?: Snippet<[{ collapsed: boolean }]>;
		/** The bottom of the sidebar, inside the navigation landmark, such as the account's entries. */
		footer?: Snippet;
		/** The navigation: `SidebarSection`s and `SidebarItem`s. */
		children?: Snippet;
		/** Other attributes, passed on to the `<aside>`. */
		[key: string]: unknown;
	} = $props();

	// Each item, by the value of its tooltip trigger: the tooltip shows the text of the one it is on,
	// and finds its element by its id.
	const items = new SvelteMap<string, SidebarItemEntry>();
	let currentItem = $state<string | null>(null);
	// The text of the item the tooltip was on when it went, which the tooltip keeps as it closes.
	let goneItemLabel = $state('');
	const tooltipText = $derived(
		currentItem === null ? '' : (items.get(currentItem)?.label() ?? goneItemLabel)
	);
	const triggerFocus = new TriggerFocus();

	const tooltipId = $props.id();
	const tooltip = useTooltip(() => ({
		id: tooltipId,
		// The id the app gives an item's element, which it keeps, or one of the sidebar's.
		ids: { trigger: (value?: string) => items.get(value ?? '')?.id() ?? `${tooltipId}-${value}` },
		openDelay: tooltipOpenDelay,
		closeDelay: tooltipCloseDelay,
		positioning: tooltipPositioning('right'),
		closeOnScroll: triggerFocus.current === null || triggerFocus.current !== currentItem,
		disabled: !collapsed,
		onTriggerValueChange: (details) => (currentItem = details.value)
	}));

	setSidebarContext({
		get collapsed() {
			return collapsed;
		},
		addItem(value, item) {
			items.set(value, item);
			return () => {
				// The tooltip on an item that goes would be left with nothing to say: it closes,
				// keeping the item's text while it zooms out.
				if (currentItem === value) {
					goneItemLabel = item.label();
					tooltip().setOpen(false);
				}
				items.delete(value);
			};
		},
		triggerAttributes: (value) => triggerFocus.attributes(value)
	});
</script>

<!-- The tooltip shows only while the sidebar is collapsed (`disabled` otherwise); its content is
     mounted only while it shows. -->
<Tooltip.RootProvider value={tooltip} lazyMount unmountOnExit>
	<aside
		class={cn(
			'group/sidebar flex h-full flex-col overflow-hidden border-r border-border bg-sunken transition-[width] duration-300',
			collapsed ? 'w-14 touch:w-18' : 'w-56',
			className
		)}
		data-slot="sidebar"
		data-collapsed={collapsed}
		{...rest}
	>
		{#if header}
			<div class="flex items-center gap-2.5 px-4.5 pt-4 pb-3.5" data-slot="sidebar-header">
				{@render header({ collapsed })}
			</div>
		{/if}
		<nav aria-label={label} class="flex min-h-0 flex-1 flex-col">
			<div
				class="flex flex-1 flex-col gap-0.5 overflow-x-hidden overflow-y-auto px-2.5 pb-3"
				data-slot="sidebar-content"
			>
				{@render children?.()}
			</div>
			{#if footer}
				<div
					class="mx-2.5 flex flex-col gap-0.5 border-t border-border py-3"
					data-slot="sidebar-footer"
				>
					{@render footer()}
				</div>
			{/if}
		</nav>
	</aside>
	<TooltipContent content={tooltipText} />
</Tooltip.RootProvider>
