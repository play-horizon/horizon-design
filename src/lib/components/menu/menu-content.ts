/**
 * The surface of a menu, shared by `Menu` and `ContextMenu` so the two can't drift: the raised (or
 * frosted) panel, bounded by the room Ark's positioner measures around the trigger or the pointer
 * (`--available-width`, `--available-height`), scrolled when its items don't fit, zooming in from
 * that trigger or pointer (`--transform-origin`), and drawn over a dialog, a sheet or a drawer that
 * holds it, as the kit's lists and popovers are.
 * @module
 */
import { cn } from '#lib/utils.js';

/** The classes of a menu's surface; `frosted` for a translucent one, `className` merged last. */
export function menuContentClass(frosted: boolean, className = ''): string {
	return cn(
		'group/options z-80 max-h-(--available-height) origin-(--transform-origin) max-w-(--available-width) min-w-36 overflow-y-auto rounded-lg border border-border-strong p-1 text-fg shadow-md inset-shadow-highlight outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
		frosted ? 'frosted' : 'bg-raised',
		className
	);
}
