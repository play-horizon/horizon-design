<!--
@component
A trigger of the card a `HoverCardGroup` shares, anywhere inside the group: an element of the
app's own, `asTrigger`, which spreads the props it receives, as `HoverCard`'s does. `value` names
the trigger to its group, whose `card(value)` is the card while it is on this trigger. Its id is the
group's `ids.trigger(value)`, or one the group makes. A trigger that goes, or whose value changes,
while the card is on it or opening on it, closes the card; one that goes as the card closes from it
lets it close, out of the pointer's reach.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { onDestroy } from 'svelte';
	import { useHoverCardContext } from '@ark-ui/svelte/hover-card';
	import { triggerPropsOf } from './opening.svelte.js';
	import { hoverCardGroup } from './group.js';

	let {
		value,
		asTrigger
	}: {
		/**
		 * The trigger's value, unique in its group, such as the id of what its card shows. A card on
		 * the trigger closes as it changes.
		 */
		value: string;
		/**
		 * The app's element: a focusable element, such as a link, that spreads the props it
		 * receives (its id, the pointer and focus handlers that open and close the card, and Ark's
		 * `data-*` attributes), after its own. Its role and accessible name are its own. Every
		 * trigger of the group has the card's `data-state`; `data-current` marks the one the card
		 * is on, opening on, or was last on, and stays once the card closes:
		 * `[data-current][data-state=open]` is the trigger of the open card.
		 */
		asTrigger: Snippet<[props: HTMLAttributes<HTMLElement>]>;
	} = $props();

	const hoverCard = useHoverCardContext();
	const triggerProps = triggerPropsOf();
	onDestroy(hoverCardGroup().addTrigger(() => value));

	// The card on this trigger's value closes as the value changes or the trigger goes: it would
	// stay open, or open once its delay ends, by an element that is no longer its trigger, placed
	// by nothing. A closed or closing card ignores the close (the group keeps the pointer from
	// holding a closing one open). An effect, as a change of `value` comes with no event to handle:
	// only its cleanup acts, telling Ark's card through `setOpen`, and it derives nothing.
	$effect(() => {
		const own = value;
		return () => {
			if (hoverCard().triggerValue === own) hoverCard().setOpen(false);
		};
	});
</script>

{@render asTrigger({ ...triggerProps(value), 'data-slot': 'hover-card-trigger' })}
