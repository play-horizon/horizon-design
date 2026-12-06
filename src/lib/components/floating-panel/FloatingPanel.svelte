<!--
@component
A panel that floats over the window and can be dragged by its header and resized by its edges
and corners (Ark FloatingPanel); `title` names it and `closeLabel` names its close button (a small
`IconButton`) and is its tooltip. Its trigger shows `trigger`, or an icon (`triggerIcon`) named by
`triggerLabel`, its tooltip too. A long title wraps beside the close button. It zooms in as it
opens and out as it closes.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { FloatingPanel, type FloatingPanelOpenChangeDetails } from '@ark-ui/svelte';
	import { Portal } from '@ark-ui/svelte/portal';
	import { cn } from '#lib/utils.js';
	import OverlayTrigger from '#lib/overlay/OverlayTrigger.svelte';
	import type { OverlayTriggerContent } from '#lib/overlay/trigger.js';
	import IconButton from '../icon-button/IconButton.svelte';
	import MingcuteCloseLine from '~icons/mingcute/close-line';

	let {
		trigger,
		triggerIcon,
		triggerLabel,
		triggerClass = '',
		title,
		children,
		closeLabel,
		frosted = false,
		class: className = '',
		open = $bindable(),
		onOpenChange,
		ids: appIds,
		...rest
	}: OverlayTriggerContent & {
		/** Classes of the trigger button, such as `buttonVariants(…)`. */
		triggerClass?: string;
		/** The panel's heading, which names it for assistive technology. */
		title: string;
		/** The panel's body, which scrolls when the panel is smaller than it. */
		children?: Snippet;
		/** Classes merged onto the panel. */
		class?: string;
		/** The close button's accessible name and tooltip, such as "Close". */
		closeLabel: string;
		/** A translucent, blurred surface: for overlays above busy content only. */
		frosted?: boolean;
		/** Whether the panel is open (bindable); unset, Ark's `defaultOpen` gives the first state. */
		open?: boolean;
		/** Called with the new state when the panel opens or closes. */
		onOpenChange?: (details: FloatingPanelOpenChangeDetails) => void;
		/** Ark's `ids`, merged with the id the kit gives the trigger, which wins. */
		ids?: ComponentProps<typeof FloatingPanel.Root>['ids'];
		/** Other props of Ark's `FloatingPanel.Root`, such as `defaultSize`, `minSize` or `resizable`. */
		[key: string]: unknown;
	} = $props();

	const resizeAxes = ['n', 'e', 's', 'w', 'ne', 'se', 'sw', 'nw'] as const;

	// The tooltip and the panel share the trigger, so both must know it by the same id.
	const triggerId = $props.id();
</script>

<FloatingPanel.Root
	ids={{ ...appIds, trigger: triggerId }}
	{open}
	onOpenChange={(details) => {
		open = details.open;
		onOpenChange?.(details);
	}}
	{...rest}
>
	<OverlayTrigger
		part={FloatingPanel.Trigger}
		{triggerId}
		class={triggerClass}
		dataSlot="floating-panel-trigger"
		{trigger}
		{triggerIcon}
		{triggerLabel}
	/>
	<Portal>
		<FloatingPanel.Positioner class="z-80">
			<FloatingPanel.Content
				class={cn(
					'relative flex flex-col overflow-hidden rounded-xl border border-border-strong shadow-lg inset-shadow-highlight data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
					frosted ? 'frosted' : 'bg-raised',
					className
				)}
				data-slot="floating-panel-content"
			>
				<FloatingPanel.Header
					class="relative flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3"
					data-slot="floating-panel-header"
				>
					<FloatingPanel.DragTrigger class="absolute inset-0 cursor-grab active:cursor-grabbing" />
					<FloatingPanel.Title
						class="relative z-10 min-w-0 text-sm font-semibold text-fg"
						data-slot="floating-panel-title"
					>
						{title}
					</FloatingPanel.Title>
					<FloatingPanel.CloseTrigger>
						{#snippet asChild(props)}
							<IconButton
								{...props()}
								label={closeLabel}
								size="sm"
								class="relative z-10 shrink-0 text-muted"
								data-slot="floating-panel-close"
							>
								<MingcuteCloseLine aria-hidden="true" />
							</IconButton>
						{/snippet}
					</FloatingPanel.CloseTrigger>
				</FloatingPanel.Header>
				{#if children}
					<div class="min-h-0 flex-1 overflow-auto p-4" data-slot="floating-panel-body">
						{@render children()}
					</div>
				{/if}
				<!-- Ark places each handle on its edge or corner; only their thickness is ours. -->
				{#each resizeAxes as axis (axis)}
					<FloatingPanel.ResizeTrigger
						{axis}
						class={axis.length === 2 ? 'size-3' : axis === 'n' || axis === 's' ? 'h-1.5' : 'w-1.5'}
						data-slot="floating-panel-resize"
					/>
				{/each}
			</FloatingPanel.Content>
		</FloatingPanel.Positioner>
	</Portal>
</FloatingPanel.Root>
