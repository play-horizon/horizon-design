/**
 * What every tooltip of the kit shares, `Tooltip`'s and the one a `Sidebar` gives all its items:
 * its delays, its placement options, the trigger props it leaves to the element they are spread
 * on, and the focus tracking that keeps a tooltip shown on keyboard focus while its trigger is
 * scrolled into view.
 * @module
 */
import type { HTMLAttributes } from 'svelte/elements';
import type { Tooltip } from '@ark-ui/svelte/tooltip';
import { overlayPositioning } from '#lib/overlay/positioning.js';

/** How long the pointer rests on a trigger before its tooltip shows, in milliseconds. */
export const tooltipOpenDelay = 200;

/** How long a tooltip stays after the pointer leaves its trigger, in milliseconds. */
export const tooltipCloseDelay = 100;

/** Ark's positioning options of a tooltip. */
export type TooltipPositioning = NonNullable<Tooltip.RootProps['positioning']>;

/**
 * The positioning options of a tooltip shown on the `placement` side of its trigger: `positioning`
 * (the app's, which wins) over the kit's, which hide the tooltip while its trigger is scrolled out
 * of sight, and clear of the edges the app reserves in the document `getDocument` gives.
 */
export function tooltipPositioning(
	placement: TooltipPositioning['placement'],
	positioning: TooltipPositioning | undefined,
	getDocument: () => Document
): TooltipPositioning {
	return overlayPositioning({ placement, hideWhenDetached: true, ...positioning }, getDocument);
}

const partAttributes = new Set(['data-scope', 'data-part', 'data-state']);

/**
 * A tooltip trigger's props but the attributes that would override another component's own on
 * the element they are spread on (a toggle's `data-state`, a popover trigger's `data-part`).
 */
export function withoutPartAttributes(
	props: HTMLAttributes<HTMLElement>
): HTMLAttributes<HTMLElement> {
	return Object.fromEntries(
		Object.entries(props).filter(([name]) => !partAttributes.has(name))
	) as HTMLAttributes<HTMLElement>;
}

/**
 * Which trigger of a tooltip holds the keyboard's focus (the focus `:focus-visible` matches, not
 * a click's), from `attributes(value)` spread on each trigger. Focusing a trigger out of sight
 * scrolls it into view, and the scroll event comes a frame later, after Ark has opened the tooltip
 * on that focus: a tooltip closing on scroll would lose the tooltip the keyboard just showed. So a
 * tooltip closes on scroll unless the trigger it is on holds that focus, however it opened (the
 * keyboard's focus, or the pointer over a trigger that has it). Ark reads that option as the
 * tooltip opens, on the trigger's `focusin` for a focus, so the capture phase records the trigger
 * first.
 */
export class TriggerFocus {
	/** The value of the trigger that holds the keyboard's focus, or `null` when none does. */
	current = $state<string | null>(null);

	/** The handlers that track the focus of the trigger whose value is `value`, merged into its props. */
	attributes(value: string): HTMLAttributes<HTMLElement> {
		return {
			onfocusincapture: (event) => {
				if (event.target instanceof Element && event.target.matches(':focus-visible')) {
					this.current = value;
				}
			},
			onfocusout: () => {
				if (this.current === value) this.current = null;
			}
		};
	}
}
