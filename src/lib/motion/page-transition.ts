/**
 * Page motion through the View Transitions API: the theme crossfade (used by `theme.set`) and the
 * navigation slide the apps start when they change screens. The animations themselves are CSS
 * (`styles/motion.css`, 0.32 s). Both skip the transition, and just apply the change, when the
 * browser has no View Transitions or the system asks for reduced motion.
 * @module
 */

/**
 * The direction of travel of a navigation, which the new screen comes in from: `forward` from the
 * end and `backward` from the start, as for a screen opened from another and the way back; `down`
 * from the bottom and `up` from the top, as between the entries of a vertical navigation.
 */
export type SlideDirection = 'forward' | 'backward' | 'down' | 'up';

/** An element that the browser can transition alone, which TypeScript's own types don't know yet. */
interface TransitionScope extends HTMLElement {
	startViewTransition(update: () => void | Promise<void>): ViewTransition;
}

/** The newest slide of each element that carries a direction. */
const activeSlides = new WeakMap<HTMLElement, ViewTransition>();
let activeCrossfade: ViewTransition | null = null;

/** Whether the system asks for reduced motion (false where there is no `matchMedia`). */
export function prefersReducedMotion(): boolean {
	return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function canTransition(): boolean {
	return (
		typeof document !== 'undefined' &&
		typeof document.startViewTransition === 'function' &&
		!prefersReducedMotion()
	);
}

/**
 * Starts a transition into the state `update` produces. The browser skips its animation when the
 * page is hidden or another transition starts, and `ready` rejects then; `update` still runs, so
 * there is nothing to report. When `update` itself fails, `updateCallbackDone` and `finished`
 * carry the error.
 */
function startTransition(
	update: () => void | Promise<void>,
	scope: Document | TransitionScope = document
): ViewTransition {
	const transition = scope.startViewTransition(update);
	transition.ready.catch(() => {});
	return transition;
}

/**
 * Crossfades the whole page into the state `update` produces (synchronously). Other CSS
 * transitions are frozen meanwhile (`data-crossfade` on `<html>`), so the crossfade is the only
 * motion. A click ends it and is passed to what lies under the pointer, as a click alone: what acts on
 * the press itself, such as a slider, needs another. Resolves when the crossfade has finished.
 */
export async function crossfadePage(update: () => void): Promise<void> {
	if (!canTransition()) {
		update();
		return;
	}
	const root = document.documentElement;
	root.dataset.crossfade = '';
	const transition = startTransition(update);
	activeCrossfade = transition;
	// What a transition captures takes no pointer: a click on the page falls on <html> meanwhile.
	const passClick = (event: MouseEvent) => {
		if (event.target !== root) return;
		transition.skipTransition();
		const under = document.elementFromPoint(event.clientX, event.clientY);
		if (under !== root) under?.dispatchEvent(new MouseEvent('click', event));
	};
	root.addEventListener('click', passClick);
	try {
		await transition.finished;
	} finally {
		root.removeEventListener('click', passClick);
		// A newer crossfade may have started meanwhile: leave its freeze in place.
		if (activeCrossfade === transition) {
			activeCrossfade = null;
			delete root.dataset.crossfade;
		}
	}
}

/**
 * What a slide's transition covers: the page's own element when the app marks it `alone` and the
 * browser can, so what lies over it (a floating navigation) stays as it is and takes every click
 * meanwhile; the whole document otherwise.
 */
function slideScope(): Document | TransitionScope {
	const region = document.querySelector<HTMLElement>('[data-slide-region="alone"]');
	return region && 'startViewTransition' in region ? (region as TransitionScope) : document;
}

/**
 * Slides the element marked `data-slide-region` out and its new content in, in the direction of
 * travel. `update` changes the page (it may be async, such as a SvelteKit navigation); the
 * returned promise resolves once `update` has run, and the slide goes on after it.
 *
 * `data-slide-region="alone"` leaves what floats over the page live while it slides. It is for an
 * element that stays while its content changes and scrolls that content itself, inside the window: one
 * that `update` replaces doesn't slide, and one the window scrolls loses its place.
 *
 * In SvelteKit, start it from `onNavigate`:
 *
 * @example
 * onNavigate((navigation) => {
 *   const direction = directionOf(navigation); // the app's own order of screens
 *   return new Promise((resolve) => {
 *     slidePage(direction, async () => {
 *       resolve();
 *       // A failed or cancelled navigation is SvelteKit's to report; the slide just ends.
 *       await navigation.complete.catch(() => {});
 *     });
 *   });
 * });
 */
export async function slidePage(
	direction: SlideDirection,
	update: () => void | Promise<void>
): Promise<void> {
	if (!canTransition()) {
		await update();
		return;
	}
	const scope = slideScope();
	const marked = scope instanceof Document ? scope.documentElement : scope;
	marked.dataset.slide = direction;
	const transition = startTransition(update, scope);
	activeSlides.set(marked, transition);
	const clear = () => {
		// A newer slide may have started meanwhile: leave its direction in place.
		if (activeSlides.get(marked) === transition) delete marked.dataset.slide;
	};
	// `finished` rejects when `update` does; that error reaches the caller through
	// `updateCallbackDone`, so here it only clears the direction.
	transition.finished.then(clear, clear);
	await transition.updateCallbackDone;
}
