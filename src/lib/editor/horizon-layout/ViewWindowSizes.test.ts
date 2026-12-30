/**
 * Tests of what a view in a document other than the page's (`ViewWindow`, in an iframe) follows: the
 * sizes of its components and the frames a model turns on come from that document's window, as the
 * page's stop while the page is hidden.
 * @module
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mount, tick, unmount } from 'svelte';
import ViewFixture from './ViewWindowSizes.test.svelte';

/** A window's `ResizeObserver`, which keeps the elements observed through it. */
function recordingObserver() {
	const observed: Element[] = [];
	class RecordingObserver {
		observe(element: Element) {
			observed.push(element);
		}
		unobserve() {}
		disconnect() {}
	}
	return { observed, ResizeObserver: RecordingObserver };
}

let frame: HTMLIFrameElement;
let view: ReturnType<typeof mount>;
let page: ReturnType<typeof recordingObserver>;
let own: ReturnType<typeof recordingObserver>;
let requestFrame: ReturnType<typeof vi.fn>;

beforeEach(async () => {
	frame = document.body.appendChild(document.createElement('iframe'));
	page = recordingObserver();
	own = recordingObserver();
	requestFrame = vi.fn(() => 1);
	vi.stubGlobal('ResizeObserver', page.ResizeObserver);
	const { contentWindow } = frame;
	if (!contentWindow) throw new Error('The frame has no window');
	Object.assign(contentWindow, {
		ResizeObserver: own.ResizeObserver,
		requestAnimationFrame: requestFrame
	});
	// A browser has it in every window; `src/test/setup.ts` gives it to the page's alone.
	contentWindow.document.defaultView!.Element.prototype.checkVisibility =
		Element.prototype.checkVisibility;
	// jsdom draws nothing, and the curve follows its canvas's size only to draw on it: what it is
	// given answers every call. The canvas is made by the page's scripts, so of the page's class.
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
		new Proxy({} as CanvasRenderingContext2D, { get: () => () => {}, set: () => true })
	);
	view = mount(ViewFixture, { target: contentWindow.document.body });
	// The preview's renderer settles a few microtasks deep.
	for (let round = 0; round < 10; round++) await tick();
});

afterEach(async () => {
	await unmount(view);
	frame.remove();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

it.each([
	'action-bar',
	'segment-group',
	'theme-switch',
	'virtual-list',
	'asset-preview-turntable',
	'console-panel',
	'curve-editor',
	'inspector-panel',
	'thumbnail-grid'
])('follows the size of the %s through its own window', (slot) => {
	const component = frame.contentDocument?.querySelector(`[data-slot=${slot}]`);
	expect(component).toBeTruthy();
	const isIn = (element: Element) => component?.contains(element);
	expect(own.observed.some(isIn)).toBe(true);
	expect(page.observed.some(isIn)).toBe(false);
});

it('turns a model on the frames of its own window', () => {
	expect(requestFrame).toHaveBeenCalled();
});
