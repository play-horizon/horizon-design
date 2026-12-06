/**
 * The segments of a `SegmentGroup`: each named by its `label`, which an icon-only segment shows as
 * its tooltip.
 * @module
 */
import type { Snippet } from 'svelte';

/**
 * One segment: its value, its label, an optional icon, and whether it can't be chosen. `label` is
 * the segment's text, or, with `iconOnly`, its tooltip and its accessible name, so an icon alone
 * is always named.
 */
export type SegmentItem = {
	/** The segment's stable, unique value. */
	value: string;
	/** Its text, translated; with `iconOnly`, its tooltip and its accessible name. */
	label: string;
	/** Whether it is off: dimmed, it can't be chosen but stays focusable, so its tooltip still names it. */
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
