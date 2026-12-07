/**
 * The touch density as script sees it, for the components whose sizes CSS can't set: a virtual
 * list's rows are placed at multiples of a height given in pixels, so `VirtualTree` reads here
 * whether it is under `data-density="touch"` (`styles/density.css`), and how many pixels the touch
 * target is, to make its rows that tall; both follow the page as it changes.
 * @module
 */
import { createSubscriber } from 'svelte/reactivity';

/** The side of a touch target, in rem: `density.css`'s `hit-area` and control heights. */
const touchTargetRem = 3;

// One observer for the whole document, while anything reads the density: the attribute may be
// set or removed on any element, at any time (an app flips it with media queries).
const subscribeToDensity = createSubscriber((update) => {
	const observer = new MutationObserver(update);
	observer.observe(document.documentElement, {
		attributes: true,
		subtree: true,
		attributeFilter: ['data-density']
	});
	return () => observer.disconnect();
});

// The root font size, while anything reads the touch target's pixels: a probe 3 rem tall, out of
// sight, reports each change of its height (an app changes the root font size with media queries
// or a text-size setting).
const subscribeToRootFontSize = createSubscriber((update) => {
	const probe = document.createElement('div');
	probe.setAttribute('aria-hidden', 'true');
	probe.style.cssText = `position: fixed; top: 0; left: 0; width: 0; height: ${touchTargetRem}rem; visibility: hidden; pointer-events: none`;
	document.body.append(probe);
	const observer = new ResizeObserver(update);
	observer.observe(probe);
	return () => {
		observer.disconnect();
		probe.remove();
	};
});

/**
 * Whether `element` is under the touch density: it, or an ancestor, has `data-density="touch"`,
 * as `density.css` matches it. Read in a reactive context (a `$derived`, a template), it updates
 * when any `data-density` of the document changes.
 */
export function isUnderTouchDensity(element: Element): boolean {
	subscribeToDensity();
	return element.closest('[data-density="touch"]') !== null;
}

/**
 * The touch target's side in CSS pixels: 3 rem at the root font size, 48 px unless the app
 * raised it. Read in a reactive context, it updates when the root font size changes.
 */
export function touchTargetPixels(): number {
	subscribeToRootFontSize();
	return touchTargetRem * parseFloat(getComputedStyle(document.documentElement).fontSize);
}
