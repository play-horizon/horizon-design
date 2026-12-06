/**
 * The items of a `ToggleGroup`: each named by its `label`, which an icon-only item shows as its
 * tooltip.
 * @module
 */
import type { Snippet } from 'svelte';

/**
 * One toggle of the group: its value, its label, an optional icon, and whether it can't be
 * pressed. `label` is the item's text, or, with `iconOnly`, its tooltip and its accessible name, so
 * an icon alone is always named.
 */
export type ToggleGroupItem = {
	/** The item's stable, unique value. */
	value: string;
	/** Its text, translated; with `iconOnly`, its tooltip and its accessible name. */
	label: string;
	/** Whether it is off: dimmed, it refuses presses but stays focusable, so its tooltip still names it. */
	disabled?: boolean;
} & (
	| {
			/** An icon before the label. */
			icon?: Snippet;
			/** Shows the label as text. */
			iconOnly?: false;
	  }
	| {
			/** The icon, shown alone. */
			icon: Snippet;
			/** Shows the icon alone, with the label as its tooltip and accessible name. */
			iconOnly: true;
	  }
);
