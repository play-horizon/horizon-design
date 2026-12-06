/**
 * The context an `Accordion` gives its `AccordionItem`s: the id it has Ark give each section's
 * trigger, so the tooltip of an icon-only trigger finds that same element (Ark's keyboard moves
 * between the triggers by these ids, so the tooltip can't give the trigger one of its own).
 * @module
 */
import { createContext } from 'svelte';

/** What an `Accordion` tells its sections. */
export interface AccordionContext {
	/** The id of the trigger of the section `value` (Ark's `ids.itemTrigger`). */
	triggerId(value: string): string;
}

const [getContext, setContext] = createContext<AccordionContext>();

/** Gives the sections under the calling `Accordion` their triggers' ids. */
export function setAccordionContext(context: AccordionContext): void {
	setContext(context);
}

/** The context of the `Accordion` around the calling section. */
export function accordionContext(): AccordionContext {
	return getContext();
}
