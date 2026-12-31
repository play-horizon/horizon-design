<!--
@component
A non-modal panel anchored to its trigger (Ark Popover), with a title, content and a footer band
on the surface colour; `frosted` for a translucent surface. It zooms in from its trigger. The
trigger is a button holding the `trigger` snippet, styled by `triggerClass`, or an icon alone
(`triggerIcon`) named by `triggerLabel`, its accessible name and its tooltip. `closeLabel` adds a
close button at the top right (a small `IconButton`), which it names and is the tooltip of; the
header keeps clear of it. The title and description name and describe the panel (without a title,
`label` names it). As it opens, it focuses the element marked `autofocus`, else its first field,
else its content (never the close button). `open` binds whether it is open; without it, Ark's
`defaultOpen` sets the first state.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { Popover, type PopoverOpenChangeDetails } from '@ark-ui/svelte';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { cn } from '#lib/utils.js';
	import { firstFieldOrContent } from '#lib/focus/initial-focus.js';
	import { followsApp } from '#lib/overlay/open.js';
	import { overlayFooterClass } from '#lib/overlay/footer.js';
	import OverlayTrigger from '#lib/overlay/OverlayTrigger.svelte';
	import type { OverlayTriggerContent } from '#lib/overlay/trigger.js';
	import { overlayPositioning, type OverlayPositioning } from '#lib/overlay/positioning.js';
	import IconButton from '../icon-button/IconButton.svelte';
	import MingcuteCloseLine from '~icons/mingcute/close-line';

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
		closeLabel,
		contentClass = '',
		frosted = false,
		open = $bindable(),
		onOpenChange,
		ids: appIds,
		positioning,
		...rest
	}: Naming &
		OverlayTriggerContent & {
			/** Classes of the trigger button, such as `buttonVariants(...)`. */
			triggerClass?: string;
			/** A line under the title, which describes the panel. */
			description?: string;
			/** The panel's content. */
			children?: Snippet;
			/** Buttons at the bottom of the panel. */
			footer?: Snippet;
			/**
			 * The close button's accessible name and tooltip, such as "Close": set, the panel has a close
			 * button at its top right.
			 */
			closeLabel?: string;
			/** Classes added to the panel. */
			contentClass?: string;
			/** A translucent, blurred surface: for overlays above busy content only. */
			frosted?: boolean;
			/** Whether the panel is open (bindable); unset, Ark's `defaultOpen` gives the first state. */
			open?: boolean;
			/** Called when the panel opens or closes, after `open` is updated. */
			onOpenChange?: (details: PopoverOpenChangeDetails) => void;
			/**
			 * Ark's `ids`, merged with the trigger's id the kit gives (its tooltip finds it by it), which
			 * wins; the content keeps the app's id, if any.
			 */
			ids?: ComponentProps<typeof Popover.Root>['ids'];
			/**
			 * Ark's positioning options, over the kit's; the overlay stays clear of the edges the app
			 * reserves (`--overlay-inset-top` and the other three) whatever they are.
			 */
			positioning?: OverlayPositioning;
			/**
			 * Other props of Ark's `Popover.Root`, such as `initialFocusEl` to focus another element
			 * first, or `autoFocus={false}` to leave the focus on the trigger. `lazyMount` is on unless
			 * set to `false`: the panel is created as it first opens, not with the page.
			 */
			[key: string]: unknown;
		} = $props();

	// The tooltip and the popover share the trigger, so both must know it by the same id. The
	// content's id is where the first focus is looked for.
	const id = $props.id();
	const triggerId = `${id}-trigger`;
	const contentId = $derived(appIds?.content ?? `${id}-content`);
	const environment = useEnvironmentContext();

	const hasHeader = $derived(Boolean(title || description));
</script>

<Popover.Root
	ids={{ ...appIds, trigger: triggerId, content: contentId }}
	initialFocusEl={firstFieldOrContent(contentId, () => environment().getDocument())}
	bind:open={() => open, followsApp}
	onOpenChange={(details) => {
		open = details.open;
		onOpenChange?.(details);
	}}
	lazyMount
	positioning={overlayPositioning(positioning, () => environment().getDocument())}
	{...rest}
>
	<OverlayTrigger
		part={Popover.Trigger}
		{triggerId}
		class={triggerClass}
		dataSlot="popover-trigger"
		{trigger}
		{triggerIcon}
		{triggerLabel}
	/>
	<OverlayPortal>
		<Popover.Positioner>
			<Popover.Content
				class={cn(
					'relative z-80 w-72 origin-(--transform-origin) overflow-hidden rounded-lg border border-border-strong text-fg shadow-md inset-shadow-highlight outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
					frosted ? 'frosted' : 'bg-raised',
					contentClass
				)}
				aria-label={title ? undefined : label}
				data-slot="popover-content"
			>
				<!-- The close button is centred on the title's first line: the header's 16 px padding plus
				     half the title's 17.9 px line, less half the 26 px button. -->
				{#if closeLabel}
					<Popover.CloseTrigger>
						{#snippet asChild(props)}
							<IconButton
								{...props()}
								label={closeLabel}
								size="sm"
								class="absolute top-3 right-3 text-muted"
								data-slot="popover-close"
							>
								<MingcuteCloseLine aria-hidden="true" />
							</IconButton>
						{/snippet}
					</Popover.CloseTrigger>
				{/if}
				{#if hasHeader}
					<div
						class={cn('flex flex-col space-y-1 p-4 pb-0', closeLabel && 'pr-11')}
						data-slot="popover-header"
					>
						{#if title}
							<Popover.Title class="text-sm leading-snug font-semibold" data-slot="popover-title">
								{title}
							</Popover.Title>
						{/if}
						{#if description}
							<Popover.Description class="text-xs text-muted" data-slot="popover-description">
								{description}
							</Popover.Description>
						{/if}
					</div>
				{/if}
				{#if children}
					<div class={cn('p-4', closeLabel && !hasHeader && 'pr-11')} data-slot="popover-body">
						{@render children()}
					</div>
				{/if}
				{#if footer}
					<div class={cn(overlayFooterClass, 'px-4')} data-slot="popover-footer">
						{@render footer()}
					</div>
				{/if}
			</Popover.Content>
		</Popover.Positioner>
	</OverlayPortal>
</Popover.Root>
