/**
 * Tests of the densities as script sees them: a touch target is 3 rem at the root font size under
 * `data-density="touch"`, 48 px under `data-density="tv"`, whatever the root font size, and none
 * without a density; the nearest density of an element or its ancestors counts; a reactive reader
 * follows the attribute as it is set and removed.
 * @module
 */
import { afterEach, describe, expect, it } from 'vitest';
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
	it('is none without a density, then follows the nearest one, the element itself included', () => {
		const section = document.createElement('section');
		const button = document.createElement('button');
		section.append(button);
		document.body.append(section);
		// At 32 px, the touch density's 3 rem (96 px) and the tv density's 48 px differ.
		document.documentElement.style.fontSize = '32px';
		expect(touchTargetPixels(button)).toBeNull();
		section.dataset.density = 'touch';
		expect(touchTargetPixels(button)).toBe(96);
		expect(touchTargetPixels(section)).toBe(96);
		document.documentElement.dataset.density = 'tv';
		expect(touchTargetPixels(button)).toBe(96);
		button.dataset.density = 'tv';
		expect(touchTargetPixels(button)).toBe(48);
		// A value that names no density is skipped, as the stylesheet skips it.
		button.dataset.density = 'compact';
		section.dataset.density = 'compact';
		expect(touchTargetPixels(button)).toBe(48);
		delete document.documentElement.dataset.density;
		expect(touchTargetPixels(button)).toBeNull();
	});

	it('is 3 rem at the root font size under the touch density, 48 px under the tv density', () => {
		const button = document.createElement('button');
		document.body.append(button);
		document.documentElement.dataset.density = 'touch';
		document.documentElement.style.fontSize = '16px';
		expect(touchTargetPixels(button)).toBe(48);
		document.documentElement.style.fontSize = '32px';
		expect(touchTargetPixels(button)).toBe(96);
		document.documentElement.dataset.density = 'tv';
		expect(touchTargetPixels(button)).toBe(48);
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
});
