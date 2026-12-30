/**
 * Tests of the page motion helpers: the change applied directly without View Transitions or with
 * reduced motion, and the slide direction set for the length of a transition, on the page's own element
 * when it slides alone.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setMedia } from '../../test/setup';
import { crossfadePage, slidePage } from './page-transition';

/** A stand-in for `document.startViewTransition` whose transition finishes when told to. */
function fakeViewTransitions(target: Document | HTMLElement = document) {
	let finish = () => {};
	const start = vi.fn((update: () => void | Promise<void>) => {
		const updateCallbackDone = Promise.resolve().then(update);
		const finished = new Promise<void>((resolve) => (finish = resolve)).then(() => undefined);
		return { updateCallbackDone, finished, ready: finished, skipTransition: () => {} };
	});
	Object.defineProperty(target, 'startViewTransition', { value: start, configurable: true });
	return { start, finish: () => finish() };
}

/** Adds a page that slides to the document, its `data-slide-region` set to `value`. */
function addRegion(value: string): HTMLElement {
	const region = document.createElement('main');
	region.dataset.slideRegion = value;
	document.body.append(region);
	return region;
}

/** A stand-in for a transition whose animation the browser skips: `ready` rejects. */
function skippedViewTransition() {
	const start = vi.fn((update: () => void | Promise<void>) => {
		const updateCallbackDone = Promise.resolve().then(update);
		return {
			updateCallbackDone,
			finished: updateCallbackDone,
			ready: Promise.reject(new DOMException('Transition was skipped', 'AbortError')),
			skipTransition: () => {}
		};
	});
	Object.defineProperty(document, 'startViewTransition', { value: start, configurable: true });
}

afterEach(() => {
	Reflect.deleteProperty(document, 'startViewTransition');
	document.body.replaceChildren();
	delete document.documentElement.dataset.slide;
});

describe('slidePage', () => {
	it('just applies the change without View Transitions', async () => {
		const update = vi.fn();
		await slidePage('forward', update);
		expect(update).toHaveBeenCalledOnce();
		expect(document.documentElement.dataset.slide).toBeUndefined();
	});

	it('sets the direction for the length of the slide', async () => {
		const fake = fakeViewTransitions();
		const update = vi.fn();
		await slidePage('backward', update);
		expect(update).toHaveBeenCalledOnce();
		expect(document.documentElement.dataset.slide).toBe('backward');
		fake.finish();
		// The direction is cleared as the transition finishes.
		await fake.start.mock.results[0].value.finished;
		expect(document.documentElement.dataset.slide).toBeUndefined();
	});

	it('transitions a page marked so alone, where the browser can', async () => {
		const whole = fakeViewTransitions();
		const region = addRegion('alone');
		const alone = fakeViewTransitions(region);
		await slidePage('forward', vi.fn());
		expect(whole.start).not.toHaveBeenCalled();
		expect(region.dataset.slide).toBe('forward');
		expect(document.documentElement.dataset.slide).toBeUndefined();
		alone.finish();
		await alone.start.mock.results[0].value.finished;
		expect(region.dataset.slide).toBeUndefined();
	});

	it('transitions the document for a page marked so in a browser that cannot', async () => {
		const whole = fakeViewTransitions();
		addRegion('alone');
		await slidePage('forward', vi.fn());
		expect(whole.start).toHaveBeenCalledOnce();
		expect(document.documentElement.dataset.slide).toBe('forward');
	});

	it('transitions the document for any other page', async () => {
		const whole = fakeViewTransitions();
		const alone = fakeViewTransitions(addRegion(''));
		await slidePage('forward', vi.fn());
		expect(alone.start).not.toHaveBeenCalled();
		expect(whole.start).toHaveBeenCalledOnce();
		expect(document.documentElement.dataset.slide).toBe('forward');
	});

	it('clears each direction once two slides of different elements have finished', async () => {
		const whole = fakeViewTransitions();
		await slidePage('down', vi.fn());
		const region = addRegion('alone');
		const alone = fakeViewTransitions(region);
		await slidePage('up', vi.fn());
		whole.finish();
		await whole.start.mock.results[0].value.finished;
		expect(document.documentElement.dataset.slide).toBeUndefined();
		expect(region.dataset.slide).toBe('up');
		alone.finish();
		await alone.start.mock.results[0].value.finished;
		expect(region.dataset.slide).toBeUndefined();
	});

	it('keeps the direction of a newer slide of the same element', async () => {
		const first = fakeViewTransitions();
		await slidePage('down', vi.fn());
		fakeViewTransitions();
		await slidePage('up', vi.fn());
		first.finish();
		await first.start.mock.results[0].value.finished;
		expect(document.documentElement.dataset.slide).toBe('up');
	});

	it.each(['forward', 'backward', 'down', 'up'] as const)('slides %s', async (direction) => {
		fakeViewTransitions();
		await slidePage(direction, vi.fn());
		expect(document.documentElement.dataset.slide).toBe(direction);
	});

	it('passes a failed update to the caller, with nothing left unhandled', async () => {
		const fake = fakeViewTransitions();
		fake.start.mockImplementationOnce((update: () => void | Promise<void>) => {
			const updateCallbackDone = Promise.resolve().then(update);
			const ready = updateCallbackDone.then(() => undefined);
			// Browsers mark `ready` as handled when the update fails (the transition is skipped).
			ready.catch(() => {});
			return {
				updateCallbackDone,
				finished: updateCallbackDone.then(() => undefined),
				ready,
				skipTransition: () => {}
			};
		});
		await expect(
			slidePage('forward', () => Promise.reject(new Error('navigation cancelled')))
		).rejects.toThrow('navigation cancelled');
		await fake.start.mock.results[0].value.finished.catch(() => {});
		expect(document.documentElement.dataset.slide).toBeUndefined();
	});

	// Vitest fails a run that leaves a rejection unhandled.
	it('applies the change of a skipped slide, with nothing left unhandled', async () => {
		skippedViewTransition();
		const update = vi.fn();
		await slidePage('forward', update);
		expect(update).toHaveBeenCalledOnce();
	});

	it('skips the transition when the system asks for reduced motion', async () => {
		const fake = fakeViewTransitions();
		setMedia('(prefers-reduced-motion: reduce)', true);
		const update = vi.fn();
		await slidePage('forward', update);
		expect(update).toHaveBeenCalledOnce();
		expect(fake.start).not.toHaveBeenCalled();
	});
});

describe('crossfadePage', () => {
	it('keeps the freeze while a newer crossfade still runs', async () => {
		const first = fakeViewTransitions();
		const one = crossfadePage(() => {});
		const finishFirst = first.finish;
		const second = fakeViewTransitions();
		const two = crossfadePage(() => {});
		finishFirst();
		await one;
		expect(document.documentElement.dataset.crossfade).toBe('');
		second.finish();
		await two;
		expect(document.documentElement.dataset.crossfade).toBeUndefined();
	});

	// Vitest fails a run that leaves a rejection unhandled.
	it('applies the change of a skipped crossfade, with nothing left unhandled', async () => {
		skippedViewTransition();
		const update = vi.fn();
		await crossfadePage(update);
		expect(update).toHaveBeenCalledOnce();
		expect(document.documentElement.dataset.crossfade).toBeUndefined();
	});

	it('freezes other transitions while the crossfade runs', async () => {
		const fake = fakeViewTransitions();
		const done = crossfadePage(() => {});
		expect(document.documentElement.dataset.crossfade).toBe('');
		fake.finish();
		await done;
		expect(document.documentElement.dataset.crossfade).toBeUndefined();
	});
});
