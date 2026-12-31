<!--
@component
A card that shows on hover or keyboard focus of its trigger (Ark HoverCard), such as the docs card
of a function, zooming in from that trigger; `frosted` for a translucent surface. It opens after
`openDelay` under the pointer, after `focusOpenDelay` on keyboard focus (the focus `:focus-visible`
matches), and never on the focus a click or a tap gives. The trigger is a button showing `trigger`,
or an icon alone (`triggerIcon`) named by `triggerLabel`, its accessible name and its tooltip. To
make an element of the app's own the trigger, such as a link that must stay one (a poster card that
leads to its page), the app passes `asTrigger` instead and spreads the props it receives onto that
element: it may be any focusable element, which keeps its own role, name and id, and gets no
tooltip. Many triggers that show the same kind of card share one with `HoverCardGroup`.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import { HoverCard } from '@ark-ui/svelte/hover-card';
	import OverlayTrigger from '#lib/overlay/OverlayTrigger.svelte';
	import type { OverlayTriggerContent } from '#lib/overlay/trigger.js';
	import { overlayPositioning, type OverlayPositioning } from '#lib/overlay/positioning.js';
	import HoverCardButton from './HoverCardButton.svelte';
	import HoverCardPanel from './HoverCardPanel.svelte';
	import { HoverCardOpening, setHoverCardOpening } from './opening.svelte.js';

	/**
	 * The trigger: the kit's button, with its content and classes, or the app's own element.
	 */
	type Trigger =
		| (OverlayTriggerContent & {
				/** Classes of the trigger button. */
				triggerClass?: string;
				asTrigger?: never;
		  })
		| {
				/**
				 * The app's own trigger, in place of the button: a focusable element, such as a link,
				 * that spreads the props it receives (the pointer and focus handlers that open and
				 * close the card, and Ark's `data-*` attributes, `data-state` among them), after its
				 * own. Its role, accessible name and id are its own: the props carry an id only when
				 * the app gives one, `ids.trigger`. It gets no tooltip.
				 */
				asTrigger: Snippet<[props: HTMLAttributes<HTMLElement>]>;
				trigger?: never;
				triggerIcon?: never;
				triggerLabel?: never;
				triggerClass?: never;
		  };

	let {
		trigger,
		triggerIcon,
		triggerLabel,
		triggerClass = '',
		asTrigger,
		children,
		contentClass = '',
		frosted = false,
		openDelay,
		focusOpenDelay,
		ids: appIds,
		positioning,
		...rest
	}: Trigger & {
		/** The card's content. */
		children?: Snippet;
		/** Classes merged onto the card. */
		contentClass?: string;
		/** A translucent, blurred surface: for overlays above busy content only. */
		frosted?: boolean;
		/** How long the pointer rests on the trigger before the card opens, in milliseconds (600). */
		openDelay?: number;
		/**
		 * How long the keyboard's focus rests on the trigger before the card opens, in
		 * milliseconds: `openDelay` unless set.
		 */
		focusOpenDelay?: number;
		/**
		 * Ark's `ids`. With `asTrigger`, `trigger` is the id the app's element gets; with the kit's
		 * button, the kit gives the button its own id, which its tooltip shares.
		 */
		ids?: ComponentProps<typeof HoverCard.Root>['ids'];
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

	// The tooltip and the card share the kit's button, so both must know it by the same id.
	const buttonId = $props.id();
	const environment = useEnvironmentContext();
	const opening = new HoverCardOpening(() => ({ pointer: openDelay, focus: focusOpenDelay }));
	setHoverCardOpening(opening);

	/**
	 * The props of the app's element: Ark's (`props`), through `opening`, with the id only when the
	 * app gives one. Without it, the element keeps its own, or has none, and Ark finds it as the
	 * card's only trigger (by `data-ownedby`).
	 */
	function appTriggerProps(props: () => HTMLAttributes<HTMLElement>): HTMLAttributes<HTMLElement> {
		const { id, ...others } = opening.triggerProps(props);
		return {
			...others,
			...(appIds?.trigger === undefined ? {} : { id }),
			'data-slot': 'hover-card-trigger'
		};
	}
</script>

<HoverCard.Root
	ids={asTrigger ? appIds : { ...appIds, trigger: buttonId }}
	openDelay={opening.openDelay}
	lazyMount
	positioning={overlayPositioning(positioning, () => environment().getDocument())}
	{...rest}
>
	{#if asTrigger}
		<HoverCard.Context>
			{#snippet render(hoverCard)}
				{@render asTrigger(appTriggerProps(() => hoverCard().getTriggerProps()))}
			{/snippet}
		</HoverCard.Context>
	{:else}
		<OverlayTrigger
			part={HoverCardButton}
			triggerId={buttonId}
			class={triggerClass}
			dataSlot="hover-card-trigger"
			{trigger}
			{triggerIcon}
			{triggerLabel}
		/>
	{/if}
	<HoverCardPanel {frosted} class={contentClass}>
		{@render children?.()}
	</HoverCardPanel>
</HoverCard.Root>
