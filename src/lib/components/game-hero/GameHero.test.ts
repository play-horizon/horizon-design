/**
 * Tests of `GameHero`: it heads the page with the game's name, at the level asked for, with its byline,
 * its tags, the page's content and its aside, links the name when told where, and leaves out what it isn't given.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from '@testing-library/svelte';
import GameHero from './GameHero.svelte';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

describe('GameHero', () => {
	it('heads the page with the game name and shows its byline, tags, content and aside', () => {
		const { getByRole, getByText } = render(GameHero, {
			name: 'Skyline Parkour',
			byline: text('by lena_n'),
			tags: text('parkour'),
			children: text('Run across the roofs.'),
			aside: text('More by lena_n')
		});
		expect(getByRole('heading', { level: 1, name: 'Skyline Parkour' })).toBeTruthy();
		for (const shown of ['by lena_n', 'parkour', 'Run across the roofs.', 'More by lena_n']) {
			expect(getByText(shown)).toBeTruthy();
		}
	});

	it('links its name to the page of the game', () => {
		const { getByRole } = render(GameHero, { name: 'Skyline Parkour', href: '/games/skyline' });
		const heading = getByRole('heading', { level: 1, name: 'Skyline Parkour' });
		const link = getByRole('link', { name: 'Skyline Parkour' });
		expect(heading.contains(link)).toBe(true);
		expect(link.getAttribute('href')).toBe('/games/skyline');
	});

	it('takes a heading of the second level, and no empty parts', () => {
		const { container, getByRole } = render(GameHero, { name: 'Skyline Parkour', headingLevel: 2 });
		expect(getByRole('heading', { level: 2, name: 'Skyline Parkour' })).toBeTruthy();
		expect(container.querySelector('img')).toBeNull();
		expect(container.querySelector('[data-slot=game-hero-aside]')).toBeNull();
	});
});
