/**
 * The content of an overlay's trigger, shared by `Menu`, `Popover`, `Sheet`, `Dialog`,
 * `AlertDialog`, `Drawer`, `FloatingPanel` and `HoverCard`: either visible content (`trigger`), or
 * an icon (`triggerIcon`) that `triggerLabel` names, as its accessible name and its tooltip. The
 * union makes an icon-only trigger without its label a type error. `OverlayTrigger` renders it.
 * @module
 */
import type { Snippet } from 'svelte';

/** An overlay's trigger: visible content, or an icon named by its label. */
export type OverlayTriggerContent =
	| {
			/** The trigger button's visible content, such as its text; no trigger when unset. */
			trigger?: Snippet;
			triggerIcon?: never;
			triggerLabel?: never;
	  }
	| {
			trigger?: never;
			/** The trigger button's icon, `aria-hidden`, when it shows nothing else. */
			triggerIcon: Snippet;
			/**
			 * The icon trigger's action, translated, such as "More actions": its accessible name and
			 * its tooltip.
			 */
			triggerLabel: string;
	  };
