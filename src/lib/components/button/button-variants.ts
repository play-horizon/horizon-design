/**
 * The button styles: `buttonVariants`, shared by `Button` and by anything that must look like a
 * button without being one (a link styled as a button: `<a class={buttonVariants({ variant:
 * 'primary' })}>`), and `iconButtonVariants`, the square icon-only button of `IconButton`, for the
 * icon-only triggers an overlay renders itself (a menu's or a popover's `triggerClass`).
 * @module
 */
import type { ClassValue } from 'clsx';
import { cn } from '#lib/utils.js';
import { focusRing } from '#lib/focus/focus-ring.js';

// Never wider than its container (a long translated label is cut short instead), and a press
// shrinks it for a moment, unless motion is reduced. Under the touch density, its hit area is at
// least 48 px each way, whatever its size.
const base = cn(
	'hit-area inline-flex max-w-full shrink-0 items-center justify-center whitespace-nowrap border font-medium transition-[background-color,--tw-gradient-from,--tw-gradient-to,border-color,color,opacity,transform] duration-150 active:scale-98 motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
	focusRing.control
);

/**
 * A button that is off while it stays focusable (`aria-disabled`): the not-allowed pointer, and no
 * press. It still takes the pointer, for its tooltip and so a press leaves the focus on it: one
 * that went through would reach what is behind, and the focus with it.
 */
const focusableOff =
	'active:scale-100 aria-disabled:pointer-events-auto aria-disabled:cursor-not-allowed';

/**
 * Each look: its colours at rest, then under the pointer (`hover`), apart so a button that is off
 * while it stays focusable and hoverable (`aria-disabled`) can leave the hover out.
 */
const variants = {
	/** A neutral button on a surface: most actions. The hover, translucent, is laid over its fill. */
	default: {
		rest: 'bg-surface bg-linear-to-r from-transparent to-transparent border-border text-fg inset-shadow-highlight',
		hover: 'hover:from-hover hover:to-hover'
	},
	/** The one main action of a screen. */
	primary: {
		rest: 'bg-primary border-primary text-on-primary font-semibold',
		hover: 'hover:bg-primary-hover hover:border-primary-hover'
	},
	/**
	 * A secondary action that should stand out: tinted with the primary colour. Hovered, its border
	 * takes the full colour: a darker tint behind the text would take it under 4.5:1.
	 */
	tint: {
		rest: 'bg-primary-subtle border-primary-border text-primary-strong',
		hover: 'hover:border-primary-strong'
	},
	/** A quiet action in toolbars and lists. */
	ghost: {
		rest: 'bg-transparent border-transparent text-fg-2',
		hover: 'hover:bg-hover hover:text-fg'
	},
	/** A destructive action next to others. */
	danger: {
		rest: 'bg-danger-subtle border-danger-border text-danger',
		hover: 'hover:border-danger'
	},
	/** The confirming action of a destructive dialog. */
	'danger-solid': {
		rest: 'bg-danger border-danger text-on-danger font-semibold',
		hover: 'hover:opacity-90'
	},
	/** An action that starts or carries on something, such as Start: a solid green. */
	'success-solid': {
		rest: 'bg-success border-success text-on-success font-semibold',
		hover: 'hover:opacity-90'
	},
	/** An action that interrupts something under way, such as Restart: a solid yellow. */
	'warning-solid': {
		rest: 'bg-warning border-warning text-on-warning font-semibold',
		hover: 'hover:opacity-90'
	},
	/** An action over game art, such as a game page's Back: a dark translucent button in both themes. */
	art: { rest: 'bg-art-scrim border-transparent text-on-art', hover: 'hover:bg-art-scrim-hover' },
	/** An action over a picture that belongs to the interface, such as a page's favourite: the
	 * theme's own frosted surface, beside `floating` panels. */
	floating: {
		rest: 'frosted border-border text-fg shadow-md inset-shadow-highlight',
		hover: 'hover:bg-raised'
	},
	/** Text that acts like a link. */
	link: {
		rest: 'border-transparent text-primary-strong underline-offset-4',
		hover: 'hover:underline'
	}
} as const;

const sizes = {
	xs: 'h-control-xs gap-1 rounded-md px-1.75 text-xs [&_svg]:size-3',
	sm: 'h-control-sm gap-1.5 rounded-md px-2.25 text-sm [&_svg]:size-3.5',
	md: 'h-control-md gap-1.5 rounded-lg px-2.75 text-sm [&_svg]:size-4',
	lg: 'h-control-lg gap-2 rounded-lg px-4.5 text-md [&_svg]:size-4.5',
	xl: 'h-control-xl gap-2.5 rounded-xl px-9 text-lg [&_svg]:size-5'
} as const;

/** The square sizes of an icon-only button: a control's height both ways, with `sizes`' radii. */
const iconSizes = {
	xs: 'size-control-xs rounded-md [&_svg]:size-3',
	sm: 'size-control-sm rounded-md [&_svg]:size-3.5',
	md: 'size-control-md rounded-lg [&_svg]:size-4',
	lg: 'size-control-lg rounded-lg [&_svg]:size-4.5',
	xl: 'size-control-xl rounded-xl [&_svg]:size-5.5'
} as const satisfies Record<keyof typeof sizes, string>;

/** A button's look. */
export type ButtonVariant = keyof typeof variants;

/**
 * A button's size: its height, xs 22 px to xl 52 px (an icon-only button's side). `xl` is for the
 * one row of actions a page is about, such as Play on a game's page.
 */
export type ButtonSize = keyof typeof sizes;

/** The classes of a button of the given variant and size, with `className` merged last. */
export function buttonVariants({
	variant = 'default',
	size = 'md',
	pill = false,
	disabled = false,
	className = ''
}: {
	/** The look. */
	variant?: ButtonVariant;
	/** The height. */
	size?: ButtonSize;
	/** Fully rounded ends. */
	pill?: boolean;
	/**
	 * Draws a button that is off but stays focusable, as a loading `Button`: give the element
	 * `aria-disabled="true"` too. It is dimmed, with the not-allowed pointer, and neither a hover
	 * nor a press changes it. One with the native `disabled` doesn't need it.
	 */
	disabled?: boolean;
	/** Classes merged last, so they win over the button's own. */
	className?: ClassValue | null;
} = {}): string {
	return cn(
		base,
		variants[variant].rest,
		disabled ? focusableOff : variants[variant].hover,
		sizes[size],
		pill && 'rounded-full',
		className
	);
}

/**
 * The classes of a square icon-only button of the given variant and size, with `className` merged
 * last: `IconButton`'s, for an icon-only trigger an overlay renders itself, which can't be an
 * `IconButton` (`<Menu triggerClass={iconButtonVariants()} …>`). Such a trigger still needs its
 * name, the same text as its tooltip.
 */
export function iconButtonVariants({
	variant = 'ghost',
	size = 'md',
	disabled = false,
	className = ''
}: {
	/** The look; `ghost` by default, as `IconButton`'s. */
	variant?: ButtonVariant;
	/** The side of the square: a control's height. */
	size?: ButtonSize;
	/**
	 * Draws a button that is off but stays focusable, its tooltip shown on hover and focus: give
	 * the element `aria-disabled="true"` too. It is dimmed, with the not-allowed pointer, and
	 * neither a hover nor a press changes it.
	 */
	disabled?: boolean;
	/** Classes merged last, so they win over the button's own. */
	className?: ClassValue | null;
} = {}): string {
	return cn(
		base,
		variants[variant].rest,
		disabled ? focusableOff : variants[variant].hover,
		iconSizes[size],
		className
	);
}
