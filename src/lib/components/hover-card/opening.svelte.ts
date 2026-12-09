/**
 * How a trigger opens the kit's hover cards, `HoverCard`'s and `HoverCardGroup`'s: on hover, after
 * `openDelay`, and on keyboard focus (the focus `:focus-visible` matches), after `focusOpenDelay`,
 * never on the focus a click or a tap gives. Each card shares a `HoverCardOpening` with its
 * triggers through a context, and each trigger takes its props from `triggerPropsOf`, which reads
 * Ark's card from the trigger's place inside it.
 * @module
 */
import { createContext } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { useHoverCardContext } from '@ark-ui/svelte/hover-card';

/** A card's open delays, in milliseconds; unset, Ark's (600 ms). */
export interface OpenDelays {
	/** How long the pointer rests on a trigger before the card opens. */
	pointer: number | undefined;
	/** How long the keyboard's focus rests on a trigger before the card opens; unset, `pointer`. */
	focus: number | undefined;
}

/**
 * Which way a card opens, by the pointer or by the keyboard's focus, and the delay that way waits.
 * Ark keeps one open delay, which it reads as the card starts opening: the trigger's handlers
 * record which way opens it before Ark's run, so `openDelay` is that way's as Ark reads it.
 */
export class HoverCardOpening {
	#byFocus = $state(false);
	readonly #delays: () => OpenDelays;

	/** `delays` returns the card's delays when read, so they follow the card's props. */
	constructor(delays: () => OpenDelays) {
		this.#delays = delays;
	}

	/** The delay of the way the card is opening, or last opened: Ark's `openDelay`. */
	get openDelay(): number | undefined {
		const { pointer, focus } = this.#delays();
		return this.#byFocus ? (focus ?? pointer) : pointer;
	}

	/**
	 * Ark's props of a trigger, from `props` (its `getTriggerProps`), whose focus handler runs only
	 * for a focus `:focus-visible` matches, and whose focus and pointer handlers first record which
	 * way opens the card. Ark doesn't open the card on a touch's pointer, so a touch records nothing.
	 *
	 * Ark's focus and pointer handlers pick their event from whether the card is open, as their
	 * props say: the props of the last render, which a focus moving from one trigger to the next
	 * makes stale (the first trigger's blur closes the card, then the next one's focus would only
	 * move it, closed). So both handlers are read from `props` as the event comes.
	 */
	triggerProps(props: () => HTMLAttributes<HTMLElement>): HTMLAttributes<HTMLElement> {
		return {
			...props(),
			onfocusin: (event) => {
				if (!(event.target instanceof Element) || !event.target.matches(':focus-visible')) return;
				this.#byFocus = true;
				props().onfocusin?.(event);
			},
			onpointerenter: (event) => {
				if (event.pointerType !== 'touch') this.#byFocus = false;
				props().onpointerenter?.(event);
			}
		};
	}
}

const [getOpening, setOpening] = createContext<HoverCardOpening>();

/** Gives the triggers inside the calling card its `opening`. */
export function setHoverCardOpening(opening: HoverCardOpening): void {
	setOpening(opening);
}

/**
 * The props of a trigger of the card around the calling component, as a function of the
 * trigger's value (Ark's `value`: unset for a card's only trigger): Ark's trigger props, through
 * the card's `HoverCardOpening`. Called as the component initialises, inside Ark's
 * `HoverCard.Root`.
 */
export function triggerPropsOf(): (value?: string) => HTMLAttributes<HTMLElement> {
	const hoverCard = useHoverCardContext();
	const opening = getOpening();
	return (value) => opening.triggerProps(() => hoverCard().getTriggerProps({ value }));
}
