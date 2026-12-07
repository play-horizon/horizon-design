/**
 * The densities as script sees them, for the components whose sizes CSS can't set: a virtual
 * list's rows are placed at multiples of a height given in pixels, so `VirtualTree` and
 * `CommandPalette` read here how tall a touch target is where they are (`styles/density.css`):
 * 3 rem under `data-density="touch"`, 48 px under `data-density="tv"`, none without a density.
 * Both the attribute and the root font size are followed as they change.
 * @module
 */
import { createSubscriber } from 'svelte/reactivity';

/** The side of a touch target under the touch density, in rem: `density.css`'s token. */
const touchTargetRem = 3;

/** The side of a touch target under the tv density, in CSS pixels: `density.css`'s token. */
const tvTargetPixels = 48;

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

// The root font size, while anything reads a touch target's pixels: a probe 3 rem tall, out of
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
 * The side of a touch target, in CSS pixels, where `element` is: under the nearest
 * `data-density` of it or its ancestors, 3 rem at the root font size for `touch` (48 px unless
 * the app raised it), 48 px for `tv`; `null` without either density. Read in a reactive context
 * (a `$derived`, a template), it updates when any `data-density` of the document, or the root
 * font size, changes.
 */
export function touchTargetPixels(element: Element): number | null {
	subscribeToDensity();
	const density = element
		.closest('[data-density="touch"], [data-density="tv"]')
		?.getAttribute('data-density');
	if (density === 'tv') return tvTargetPixels;
	if (density !== 'touch') return null;
	subscribeToRootFontSize();
	return touchTargetRem * parseFloat(getComputedStyle(document.documentElement).fontSize);
}
