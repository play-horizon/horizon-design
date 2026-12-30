/**
 * Tests of the touch density as script sees it: a touch target is 3 rem at the root font size
 * under `data-density="touch"`, on an element or any of its ancestors, and none without it; a
 * reactive reader follows the attribute as it is set and removed, in the element's own document.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { touchTargetPixels } from './density.svelte';

afterEach(() => {
	delete document.documentElement.dataset.density;
	document.documentElement.style.fontSize = '';
	document.body.replaceChildren();
});

/** Waits for the mutation observers to have run: they run in a microtask after the change. */
const observed = () => new Promise<void>((resolve) => queueMicrotask(resolve));

describe('touchTargetPixels', () => {
	it('is none without the density, then follows it on the element or an ancestor', () => {
		const section = document.createElement('section');
		const button = document.createElement('button');
		section.append(button);
		document.body.append(section);
		document.documentElement.style.fontSize = '16px';
		expect(touchTargetPixels(button)).toBeNull();
		section.dataset.density = 'touch';
		expect(touchTargetPixels(button)).toBe(48);
		expect(touchTargetPixels(section)).toBe(48);
		section.dataset.density = 'compact';
		expect(touchTargetPixels(button)).toBeNull();
		button.dataset.density = 'touch';
		expect(touchTargetPixels(button)).toBe(48);
		// A value that names no density is skipped, as the stylesheet skips it.
		button.dataset.density = 'compact';
		expect(touchTargetPixels(button)).toBeNull();
	});

	it('is 3 rem at the root font size under the touch density', () => {
		const button = document.createElement('button');
		document.body.append(button);
		document.documentElement.dataset.density = 'touch';
		document.documentElement.style.fontSize = '16px';
		expect(touchTargetPixels(button)).toBe(48);
		document.documentElement.style.fontSize = '32px';
		expect(touchTargetPixels(button)).toBe(96);
	});

	it('updates a reactive reader as the attribute is set and removed', async () => {
		const button = document.createElement('button');
		document.body.append(button);
		document.documentElement.style.fontSize = '16px';
		const seen: (number | null)[] = [];
		const stop = $effect.root(() => {
			$effect(() => {
				seen.push(touchTargetPixels(button));
			});
		});
		flushSync();
		document.documentElement.dataset.density = 'touch';
		await observed();
		flushSync();
		delete document.documentElement.dataset.density;
		await observed();
		flushSync();
		stop();
		expect(seen).toEqual([null, 48, null]);
	});

	it("follows the element's own document, in a window of its own", async () => {
		const frame = document.body.appendChild(document.createElement('iframe'));
		const own = frame.contentDocument as Document;
		// The root font size's probe is observed through its window: the page's own observers wait
		// while the page is hidden.
		const observe = vi.fn();
		class OwnResizeObserver {
			observe = observe;
			unobserve() {}
			disconnect() {}
		}
		Object.assign(own.defaultView as Window, { ResizeObserver: OwnResizeObserver });
		const button = own.body.appendChild(own.createElement('button'));
		document.documentElement.style.fontSize = '32px';
		own.documentElement.style.fontSize = '16px';
		const seen: (number | null)[] = [];
		const stop = $effect.root(() => {
			$effect(() => {
				seen.push(touchTargetPixels(button));
			});
		});
		flushSync();
		own.documentElement.dataset.density = 'touch';
		await observed();
		flushSync();
		expect(observe).toHaveBeenCalledOnce();
		stop();
		expect(seen).toEqual([null, 48]);
	});
});
