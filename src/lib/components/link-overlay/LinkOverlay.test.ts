/**
 * Tests of `LinkOverlay`: its text names the link, and the types require that text.
 * @module
 */
import { describe, expect, it } from 'vitest';
import type { ComponentProps } from 'svelte';
import { createRawSnippet } from 'svelte';
import { render } from '@testing-library/svelte';
import LinkOverlay from './LinkOverlay.svelte';

describe('LinkOverlay', () => {
	it('is named by its text', () => {
		const children = createRawSnippet(() => ({ render: () => '<span>Neon Drift</span>' }));
		const { getByRole } = render(LinkOverlay, { href: '/games/neon-drift', children });
		expect(getByRole('link', { name: 'Neon Drift' }).getAttribute('href')).toBe(
			'/games/neon-drift'
		);
	});

	it('requires its text', () => {
		// @ts-expect-error `children`, the link's text, is required: an empty link has no name.
		const props: ComponentProps<typeof LinkOverlay> = { href: '/games/neon-drift' };
		expect(props.children).toBeUndefined();
	});
});
