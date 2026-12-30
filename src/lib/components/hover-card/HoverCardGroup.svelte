<!--
@component
One card shared by many triggers (Ark HoverCard, with several triggers): `children` lays out the
triggers, each a `HoverCardTrigger` with its `value`, anywhere inside it, and `card(value)` renders
the card of the trigger it is on. However many triggers a grid of cards has, it runs one card,
not one per trigger. The card opens as `HoverCard`'s does, on hover after `openDelay` and on
keyboard focus after `focusOpenDelay`, and moves to another trigger the pointer enters while it is
open; it keeps the content of the trigger it was on while it closes.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import { HoverCard } from '@ark-ui/svelte/hover-card';
	import { cn } from '#lib/utils.js';
	import { overlayPositioning, type OverlayPositioning } from '#lib/overlay/positioning.js';
	import HoverCardPanel from './HoverCardPanel.svelte';
	import { HoverCardOpening, setHoverCardOpening } from './opening.svelte.js';
	import { setHoverCardGroup } from './group.js';

	type ArkIds = NonNullable<ComponentProps<typeof HoverCard.Root>['ids']>;

	let {
		children,
		card,
		contentClass = '',
		frosted = false,
		openDelay,
		focusOpenDelay,
		ids: appIds,
		positioning,
		...rest
	}: {
		/** The triggers (`HoverCardTrigger`s), laid out as the app needs, such as a grid of cards. */
		children: Snippet;
		/**
		 * The card's content for the trigger whose value is `value`. The card keeps the content of
		 * the trigger it was on once closed, so `value` may name a trigger that has gone since:
		 * the snippet handles a value it no longer knows.
		 */
		card: Snippet<[value: string]>;
		/** Classes merged onto the card. */
		contentClass?: string;
		/** A translucent, blurred surface: for overlays above busy content only. */
		frosted?: boolean;
		/** How long the pointer rests on a trigger before the card opens, in milliseconds (600). */
		openDelay?: number;
		/**
		 * How long the keyboard's focus rests on a trigger before the card opens, in milliseconds:
		 * `openDelay` unless set. A longer one lets a remote cross a grid without opening the card
		 * of every trigger it passes.
		 */
		focusOpenDelay?: number;
		/**
		 * Ark's `ids`; `trigger` gives each trigger's id from its value, such as the id a spatial
		 * navigation library knows the element by.
		 */
		ids?: Omit<ArkIds, 'trigger'> & { trigger?: (value: string) => string };
		/**
		 * Ark's positioning options, over the kit's; the overlay stays clear of the edges the app
		 * reserves (`--overlay-inset-top` and the other three) whatever they are.
		 */
		positioning?: OverlayPositioning;
		/**
		 * Other props of Ark's `HoverCard.Root`, such as `closeDelay`. `lazyMount` is
		 * on unless set to `false`: the card is created as it first opens, not with the page.
		 */
		[key: string]: unknown;
	} = $props();

	const groupId = $props.id();
	const environment = useEnvironmentContext();
	const opening = new HoverCardOpening(() => ({ pointer: openDelay, focus: focusOpenDelay }));
	setHoverCardOpening(opening);
	// Each mounted trigger's value, read when needed: the card ignores the pointer while the trigger
	// it is on has gone, so a card closing from it can't be held open by the pointer entering it.
	const triggers = new SvelteSet<() => string>();
	setHoverCardGroup({
		addTrigger(value) {
			triggers.add(value);
			return () => triggers.delete(value);
		}
	});

	/** Whether no mounted trigger has the value `value`. */
	function hasGone(value: string): boolean {
		for (const triggerValue of triggers) if (triggerValue() === value) return false;
		return true;
	}

	/** Each trigger's id: the app's, or the group's, from the trigger's value. */
	function triggerId(value?: string): string {
		// Ark also asks for the id of a trigger with no value, which no trigger of a group is.
		if (value === undefined) return `${groupId}-trigger`;
		return appIds?.trigger?.(value) ?? `${groupId}-trigger-${value}`;
	}
</script>

<HoverCard.Root
	ids={{ ...appIds, trigger: triggerId }}
	openDelay={opening.openDelay}
	lazyMount
	positioning={overlayPositioning(positioning, () => environment().getDocument())}
	{...rest}
>
	{@render children()}
	<HoverCard.Context>
		{#snippet render(hoverCard)}
			{@const value = hoverCard().triggerValue}
			<HoverCardPanel
				{frosted}
				class={cn(contentClass, value !== null && hasGone(value) && 'pointer-events-none')}
			>
				{#if value !== null}
					{@render card(value)}
				{/if}
			</HoverCardPanel>
		{/snippet}
	</HoverCard.Context>
</HoverCard.Root>
