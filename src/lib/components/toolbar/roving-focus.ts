/**
 * The keyboard of `Toolbar`, the ARIA toolbar pattern: the bar is one stop of the Tab order, on
 * the control that had the focus last (its first one at first), and the arrow keys move the focus
 * between its controls, Home and End to the first and the last. An attachment on the bar keeps
 * every control but that one out of the Tab order (`tabindex="-1"`), as controls come and go, are
 * turned off, or are hidden and shown (by an attribute, a class or a media query).
 * @module
 */
import type { Attachment } from 'svelte/attachments';
import { windowOf } from '#lib/own-window.js';

/** How a bar lays its controls out: a row (Left and Right) or a column (Up and Down). */
export type ToolbarOrientation = 'horizontal' | 'vertical';

/** The controls the focus moves between: a bar's buttons, links and fields. */
const controls = 'button, a[href], input:not([type="hidden"]), select, textarea';

/** The fields, in which the arrow keys move the caret and the Home and End keys too. */
const fields = 'input, select, textarea, [contenteditable]';

/**
 * Makes the bar's enabled, shown controls one Tab stop moved by the arrow keys (the left and right
 * ones, swapped in a right-to-left bar, or the up and down ones of a column), Home and End, wrapping
 * at the ends.
 */
export function rovingFocus(orientation: ToolbarOrientation): Attachment<HTMLElement> {
	return (bar) => attachRovingFocus(bar, orientation);
}

function attachRovingFocus(bar: HTMLElement, orientation: ToolbarOrientation): () => void {
	let current: HTMLElement | undefined;

	const enabledControls = () =>
		Array.from(bar.querySelectorAll<HTMLElement>(controls)).filter(
			(control) =>
				!control.matches(':disabled') && control.checkVisibility({ visibilityProperty: true })
		);

	// A control that CSS hides or shows, often with no attribute changed (a media query does it),
	// changes size, to or from nothing: so each control's size is watched.
	const watched = new Set<HTMLElement>();
	const sizes = new (windowOf(bar).ResizeObserver)(() => update());

	const watchSizes = () => {
		for (const control of watched) {
			if (bar.contains(control)) continue;
			sizes.unobserve(control);
			watched.delete(control);
		}
		for (const control of bar.querySelectorAll<HTMLElement>(controls)) {
			if (watched.has(control)) continue;
			// Observing a control again would report its size again, and update again, endlessly.
			sizes.observe(control);
			watched.add(control);
		}
	};

	const update = () => {
		const all = enabledControls();
		if (!current || !all.includes(current)) current = all[0];
		// Every control, the hidden and disabled ones too: none but the current one is a Tab stop.
		for (const control of bar.querySelectorAll<HTMLElement>(controls)) {
			control.tabIndex = control === current ? 0 : -1;
		}
		watchSizes();
	};

	/** How far along the bar a key moves the focus; undefined for a key that isn't one of its arrows. */
	const step = (key: string): number | undefined => {
		if (orientation === 'vertical') return { ArrowDown: 1, ArrowUp: -1 }[key];
		const forward = getComputedStyle(bar).direction === 'rtl' ? -1 : 1;
		return { ArrowRight: forward, ArrowLeft: -forward }[key];
	};

	const onFocusIn = (event: FocusEvent) => {
		if (!(event.target instanceof HTMLElement)) return;
		if (!enabledControls().includes(event.target)) return;
		current = event.target;
		update();
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		if (!(event.target instanceof HTMLElement) || event.target.closest(fields)) return;
		const all = enabledControls();
		const index = all.indexOf(event.target);
		if (index < 0) return;
		const next = step(event.key);
		let target: HTMLElement | undefined;
		if (next !== undefined) target = all[(index + next + all.length) % all.length];
		else if (event.key === 'Home') target = all[0];
		else if (event.key === 'End') target = all.at(-1);
		if (!target) return;
		event.preventDefault();
		target.focus();
	};

	update();
	bar.addEventListener('focusin', onFocusIn);
	bar.addEventListener('keydown', onKeyDown);
	const changes = new MutationObserver(update);
	changes.observe(bar, {
		subtree: true,
		childList: true,
		attributes: true,
		// What hides or turns off a control without changing its size (`visibility: hidden`); the
		// update writes only `tabindex`, which isn't watched.
		attributeFilter: ['disabled', 'class', 'style', 'hidden']
	});
	return () => {
		changes.disconnect();
		sizes.disconnect();
		bar.removeEventListener('focusin', onFocusIn);
		bar.removeEventListener('keydown', onKeyDown);
	};
}
