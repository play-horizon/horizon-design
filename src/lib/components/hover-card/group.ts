/**
 * The context a `HoverCardGroup` gives its `HoverCardTrigger`s: each trigger tells the group it is
 * there, and its value, so the group knows when the trigger its card is on has gone.
 * @module
 */
import { createContext } from 'svelte';

/** What a `HoverCardGroup` tells its triggers. */
export interface HoverCardGroupContext {
	/**
	 * Tells the group of a trigger, whose value `value` returns when read; returns what takes it
	 * back, when the trigger goes.
	 */
	addTrigger(value: () => string): () => void;
}

const [getContext, setContext] = createContext<HoverCardGroupContext>();

/** Gives the triggers inside the calling group its context. */
export function setHoverCardGroup(context: HoverCardGroupContext): void {
	setContext(context);
}

/** The context of the `HoverCardGroup` around the calling trigger; throws outside any group. */
export function hoverCardGroup(): HoverCardGroupContext {
	return getContext();
}
