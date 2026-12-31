/**
 * Tests of `TopNavigation`: a named landmark whose active item is the current page.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import TopNavigation from './TopNavigation.svelte';

describe('TopNavigation', () => {
	it('is named and marks the active item as the current page', async () => {
		const items = (active: string) =>
			['Home', 'Discover'].map((label) => ({ label, href: `/${label}`, active: label === active }));
		const { getByRole, rerender } = render(TopNavigation, { label: 'Main', items: items('Home') });
		expect(getByRole('navigation', { name: 'Main' })).toBeTruthy();
		const current = (name: string) => getByRole('link', { name }).getAttribute('aria-current');
		expect([current('Home'), current('Discover')]).toEqual(['page', null]);

		await rerender({ items: items('Discover') });
		expect([current('Home'), current('Discover')]).toEqual([null, 'page']);
	});
});
