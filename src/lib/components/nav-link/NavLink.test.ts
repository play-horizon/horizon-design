/**
 * Tests of `NavLink` and `navLinkVariants`: the link leads where it is told, `current` marks it
 * as the current page's, its text and `href` are required, and the classes keep the kit's focus
 * ring and the app's own classes.
 * @module
 */
import { describe, expect, it } from 'vitest';
import type { ComponentProps } from 'svelte';
import { createRawSnippet } from 'svelte';
import { render } from '@testing-library/svelte';
import { focusRing } from '#lib/focus/focus-ring.js';
import NavLink from './NavLink.svelte';
import { navLinkVariants } from './nav-link-variants';

const text = createRawSnippet(() => ({ render: () => '<span>Games</span>' }));

describe('NavLink', () => {
	it('is a link named by its text, not marked current by default', () => {
		const { getByRole } = render(NavLink, { href: '/games', children: text });
		const link = getByRole('link', { name: 'Games' });
		expect(link.getAttribute('href')).toBe('/games');
		expect(link.hasAttribute('aria-current')).toBe(false);
	});

	it('marks the current page with aria-current', () => {
		const { getByRole } = render(NavLink, { href: '/games', current: true, children: text });
		expect(getByRole('link', { name: 'Games' }).getAttribute('aria-current')).toBe('page');
	});

	it('requires its text and its href', () => {
		// @ts-expect-error `children`, the link's text, is required: an empty link has no name.
		const withoutText: ComponentProps<typeof NavLink> = { href: '/games' };
		// @ts-expect-error `href` is required: a navigation link leads somewhere.
		const withoutHref: ComponentProps<typeof NavLink> = { children: text };
		expect([withoutText.children, withoutHref.href]).toEqual([undefined, undefined]);
	});
});

describe('navLinkVariants', () => {
	it('holds the control focus ring and merges the app classes last', () => {
		const classes = navLinkVariants({ className: 'px-4' }).split(' ');
		expect(focusRing.control.split(' ').every((name) => classes.includes(name))).toBe(true);
		expect(classes).toContain('px-4');
		expect(classes).not.toContain('px-3');
	});
});
