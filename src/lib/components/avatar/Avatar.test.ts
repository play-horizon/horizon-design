/**
 * Tests of `Avatar`: the same box with or without an image at every size (the image laid over the
 * disc, out of the layout, and not draggable apart from what holds it), its name for assistive technology, and its colour, from `tone` or
 * else from `personId`, one of which is required.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import Avatar from './Avatar.svelte';

const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

describe('Avatar', () => {
	it('has the same box with or without an image, at every size', () => {
		for (const size of sizes) {
			const initials = render(Avatar, { size, personId: 'rayan-m', fallback: 'RM' });
			const box = initials.container.querySelector('[data-slot="avatar"]')?.className;
			initials.unmount();
			const image = render(Avatar, { size, personId: 'rayan-m', fallback: 'RM', src: 'face.png' });
			expect(image.container.querySelector('[data-slot="avatar"]')?.className).toBe(box);
			const picture = image.container.querySelector('[data-slot="avatar-image"]');
			expect(picture?.classList.contains('absolute')).toBe(true);
			expect(picture?.classList.contains('inset-0')).toBe(true);
			expect(picture?.getAttribute('draggable')).toBe('false');
			image.unmount();
		}
	});

	it('is one named image with alt, and decorative without', () => {
		const named = render(Avatar, { personId: 'rayan-m', fallback: 'RM', alt: 'Rayan M.' });
		expect(named.getByRole('img', { name: 'Rayan M.' })).toBeTruthy();
		named.unmount();
		const decorative = render(Avatar, { personId: 'rayan-m', fallback: 'RM' });
		expect(
			decorative.container.querySelector('[data-slot="avatar"]')?.getAttribute('aria-hidden')
		).toBe('true');
	});

	it('takes its colour from tone, else from personId, and requires one', () => {
		const toneOfFallback = (props: ComponentProps<typeof Avatar>) => {
			const { container, unmount } = render(Avatar, props);
			const fallback = container.querySelector('[data-slot="avatar-fallback"]');
			const tone = [...(fallback?.classList ?? [])].find((name) => name.startsWith('bg-avatar-'));
			unmount();
			return tone;
		};
		// FNV-1a('rayan-m') % 5 + 1 = 3.
		expect(toneOfFallback({ personId: 'rayan-m', fallback: 'RM' })).toBe('bg-avatar-3');
		expect(toneOfFallback({ personId: 'rayan-m', tone: 5, fallback: 'RM' })).toBe('bg-avatar-5');
		expect(toneOfFallback({ tone: 4, fallback: 'RM' })).toBe('bg-avatar-4');
		// @ts-expect-error `personId` or `tone` is required: initials alone would collide.
		const props: ComponentProps<typeof Avatar> = { fallback: 'RM' };
		expect(props.personId).toBeUndefined();
	});
});
