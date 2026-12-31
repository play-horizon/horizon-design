/**
 * Test setup for jsdom: the browser APIs the components use and jsdom lacks. `matchMedia`
 * answers from `mediaState` (tests flip `prefers-color-scheme` and `prefers-reduced-motion` with
 * `setMedia`), `ResizeObserver` and `IntersectionObserver` do nothing, nor do an element's
 * `scrollTo` and `scrollIntoView`, and `elementFromPoint` and `elementsFromPoint` find nothing (jsdom has no layout), a canvas has no context
 * (jsdom draws nothing), and `checkVisibility` reads the computed `display` and `visibility`. The
 * tooltips' code, which loads on demand, is loaded once before the tests: its first import takes
 * real time, which the fake clock would not wait for, while a later one is a resolved promise it
 * flushes. Components are unmounted after each test by the testing library's own setup
 * (`svelteTesting` in vite.config.ts), and a test that ran on the fake clock
 * (`vi.useFakeTimers()`) leaves the real one to the next, as one that told screen readers something
 * takes it back.
 * @module
 */
import { afterEach, vi } from 'vitest';
import { cleanup as silence } from 'horizon-drag-and-drop/live-region';
import { loadTooltipMachine } from '#lib/components/tooltip/index.js';

type Listener = (event: MediaQueryListEvent) => void;

const mediaState = new Map<string, boolean>();
const listeners = new Map<string, Set<Listener>>();

/** Sets whether a media query matches, and notifies its listeners. */
export function setMedia(query: string, matches: boolean): void {
	mediaState.set(query, matches);
	for (const listener of listeners.get(query) ?? []) {
		listener({ matches, media: query } as MediaQueryListEvent);
	}
}

window.matchMedia = (query: string): MediaQueryList => {
	const set = listeners.get(query) ?? new Set<Listener>();
	listeners.set(query, set);
	return {
		media: query,
		get matches() {
			return mediaState.get(query) ?? false;
		},
		onchange: null,
		addEventListener: (_type: string, listener: Listener) => set.add(listener),
		removeEventListener: (_type: string, listener: Listener) => set.delete(listener),
		addListener: (listener: Listener) => set.add(listener),
		removeListener: (listener: Listener) => set.delete(listener),
		dispatchEvent: () => true
	} as MediaQueryList;
};

globalThis.ResizeObserver = class {
	observe() {}
	unobserve() {}
	disconnect() {}
};

globalThis.IntersectionObserver = class {
	readonly root = null;
	readonly rootMargin = '0px';
	readonly scrollMargin = '0px';
	readonly thresholds = [0];
	observe() {}
	unobserve() {}
	disconnect() {}
	takeRecords(): IntersectionObserverEntry[] {
		return [];
	}
};

// jsdom has no layout, so nothing scrolls: Ark scrolls a select's opening list to its top, and
// `ColorPicker` its popover to the thumb a key moves.
Element.prototype.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};

// Without a layout no element is under a point, for which a browser answers `null`. Ark's toasts
// ask, once they have settled, whether the pointer that was on them still is; a drag, what it is over.
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];

// jsdom draws nothing: a canvas has no context (as a browser without one answers), where jsdom
// would report each call as not implemented.
HTMLCanvasElement.prototype.getContext = () => null;

/**
 * Whether the element is rendered: neither it nor an ancestor is `display: none` (and, with
 * `visibilityProperty`, it isn't `visibility: hidden`), as the browser's `checkVisibility` says.
 */
Element.prototype.checkVisibility = function (
	this: Element,
	options?: CheckVisibilityOptions
): boolean {
	if (options?.visibilityProperty && getComputedStyle(this).visibility === 'hidden') return false;
	if (getComputedStyle(this).display === 'none') return false;
	return this.parentElement?.checkVisibility() ?? true;
};

afterEach(() => {
	mediaState.clear();
	silence();
	vi.useRealTimers();
});

await loadTooltipMachine();
