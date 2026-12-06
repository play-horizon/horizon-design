/**
 * Tests of the touch density as script sees it: an element is under it when it, or an ancestor,
 * has `data-density="touch"`; a reactive reader follows the attribute as it is set and removed;
 * and the touch target is 3 rem at the root font size.
 * @module
 */
import { afterEach, describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { isUnderTouchDensity, touchTargetPixels } from './density.svelte';

afterEach(() => {
	delete document.documentElement.dataset.density;
	document.documentElement.style.fontSize = '';
	document.body.replaceChildren();
});

/** Waits for the mutation observers to have run: they run in a microtask after the change. */
const observed = () => new Promise<void>((resolve) => queueMicrotask(resolve));

describe('isUnderTouchDensity', () => {
	it('is true for an element under data-density="touch", itself included', () => {
		const section = document.createElement('section');
		const button = document.createElement('button');
		section.append(button);
		document.body.append(section);
		expect(isUnderTouchDensity(button)).toBe(false);
		section.dataset.density = 'touch';
		expect(isUnderTouchDensity(button)).toBe(true);
		expect(isUnderTouchDensity(section)).toBe(true);
		section.dataset.density = 'compact';
		expect(isUnderTouchDensity(button)).toBe(false);
	});

	it('updates a reactive reader as the attribute is set and removed', async () => {
		const button = document.createElement('button');
		document.body.append(button);
		const seen: boolean[] = [];
		const stop = $effect.root(() => {
			$effect(() => {
				seen.push(isUnderTouchDensity(button));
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
		expect(seen).toEqual([false, true, false]);
	});
});

describe('touchTargetPixels', () => {
	it('is 3 rem at the root font size', () => {
		document.documentElement.style.fontSize = '16px';
		expect(touchTargetPixels()).toBe(48);
		document.documentElement.style.fontSize = '32px';
		expect(touchTargetPixels()).toBe(96);
	});
});
