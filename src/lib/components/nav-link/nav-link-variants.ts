/**
 * The navigation link's classes, `navLinkVariants`: a link of a header's navigation (a top bar),
 * where `Sidebar` and `BottomNavigation` cover the side and bottom bars. Shared by `NavLink` and
 * by a link the app renders itself, such as a router's.
 * @module
 */
import type { ClassValue } from 'clsx';
import { cn } from '#lib/utils.js';
import { focusRing } from '#lib/focus/focus-ring.js';

/**
 * The classes of a navigation link, with `className` merged last: a control-high link with
 * medium text, quiet at rest, filled under the pointer, and, as the current page's
 * (`aria-current="page"`), the primary tint with primary text; its weight never changes, so the
 * bar never shifts. It takes the control focus ring and, under the touch density, a 48 px hit
 * area.
 *
 * @example
 * ```svelte
 * <a href="/games" aria-current={current ? 'page' : undefined} class={navLinkVariants()}>Games</a>
 * ```
 */
export function navLinkVariants({
	className = ''
}: {
	/** Classes merged last, so they win over the link's own. */
	className?: ClassValue | null;
} = {}): string {
	return cn(
		'hit-area inline-flex h-control-md max-w-full shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium whitespace-nowrap text-fg-2 transition-colors [&_svg]:size-4 [&_svg]:shrink-0',
		'not-aria-[current=page]:hover:bg-hover not-aria-[current=page]:hover:text-fg',
		'aria-[current=page]:bg-primary-subtle aria-[current=page]:text-primary-strong',
		focusRing.control,
		className
	);
}
