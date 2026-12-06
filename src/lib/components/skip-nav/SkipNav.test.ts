/**
 * Tests of `SkipNav`: its text names the link to the main content, and the types require it.
 * @module
 */
import { describe, expect, it } from 'vitest';
import type { ComponentProps } from 'svelte';
import { createRawSnippet } from 'svelte';
import { render } from '@testing-library/svelte';
import SkipNav from './SkipNav.svelte';

describe('SkipNav', () => {
	it('is named by its text and leads to the main content', () => {
		const children = createRawSnippet(() => ({ render: () => '<span>Skip to content</span>' }));
		const { getByRole } = render(SkipNav, { children });
		expect(getByRole('link', { name: 'Skip to content' }).getAttribute('href')).toBe(
			'#main-content'
		);
	});

	it('requires its text', () => {
		// @ts-expect-error `children`, the link's text, is required: an empty link has no name.
		const props: ComponentProps<typeof SkipNav> = { href: '#main' };
		expect(props.children).toBeUndefined();
	});
});
