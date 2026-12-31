/**
 * Tests of `GameCard`: the card's link or button carries the game's name, its controls stay
 * outside the link and keep their clicks, its images load lazily, with neither `href` nor `onclick` it is a plain display, and without a
 * thumbnail its art is a game icon on the sunken fill.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import GameCard from './GameCard.svelte';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));
const play = createRawSnippet(() => ({ render: () => '<button type="button">Play</button>' }));

describe('GameCard', () => {
	it('links to the game by its name, with the meta line', () => {
		const { getByRole, getByText } = render(GameCard, {
			name: 'Skyline Parkour',
			href: '/games/skyline',
			meta: text('parkour · platformer')
		});
		expect(getByRole('link', { name: 'Skyline Parkour' }).getAttribute('href')).toBe(
			'/games/skyline'
		);
		expect(getByText('parkour · platformer')).toBeTruthy();
	});

	it('keeps its control outside the link, as its own button', async () => {
		const onclick = vi.fn();
		const { getByRole } = render(GameCard, {
			name: 'Neon Drift',
			onclick,
			end: play
		});
		const card = getByRole('button', { name: 'Neon Drift' });
		const action = getByRole('button', { name: 'Play' });
		expect(card.contains(action)).toBe(false);
		await fireEvent.click(card);
		expect(onclick).toHaveBeenCalledOnce();
	});

	it('takes a click on a titled mark for its own, with its modifier keys, but not on a control', async () => {
		const onclick = vi.fn();
		const { container, getByRole, getByText } = render(GameCard, {
			name: 'Neon Drift',
			onclick,
			meta: createRawSnippet(() => ({
				render: () =>
					'<div><span title="Everyone">All ages</span><button>Follow</button><span role="link" aria-disabled="true">Studio</span></div>'
			}))
		});
		await fireEvent.click(getByRole('button', { name: 'Follow' }));
		await fireEvent.click(getByText('Studio'));
		expect(onclick).not.toHaveBeenCalled();
		const reached = vi.fn();
		container.addEventListener('click', reached);
		await fireEvent.click(getByText('All ages'), { ctrlKey: true });
		expect(onclick).toHaveBeenCalledOnce();
		expect(onclick.mock.lastCall![0].ctrlKey).toBe(true);
		// What holds the card sees one click.
		expect(reached).toHaveBeenCalledOnce();
	});

	it('loads its images as they come near the view', () => {
		const { container } = render(GameCard, {
			name: 'Neon Drift',
			thumbnail: '/neon.webp',
			icon: '/neon-icon.webp'
		});
		const images = [...container.querySelectorAll('img')];
		expect(images).toHaveLength(2);
		for (const image of images) expect(image.getAttribute('loading')).toBe('lazy');
	});

	it('draws a game icon on the sunken fill in place of a missing thumbnail', () => {
		const { container } = render(GameCard, { name: 'Rooftop trials' });
		const art = container.querySelector('[data-slot=game-card-art]');
		expect(art?.classList.contains('bg-sunken')).toBe(true);
		expect(art?.querySelectorAll('svg[aria-hidden=true]')).toHaveLength(1);
		const drawn = render(GameCard, { name: 'Neon Drift', thumbnail: '/neon.webp' });
		expect(drawn.container.querySelector('svg')).toBeNull();
	});

	it('is a plain display with neither href nor onclick', () => {
		const { container, getByText } = render(GameCard, {
			name: 'Quiet Woods',
			meta: text('Developer')
		});
		expect(getByText('Quiet Woods').tagName).toBe('SPAN');
		expect(getByText('Developer')).toBeTruthy();
		expect(container.querySelector('a, button, [tabindex]')).toBeNull();
		expect(container.innerHTML).not.toContain('hover:-translate');
		expect(container.querySelector('[data-interactive]')).toBeNull();
	});

	it('marks the current card for the eye and for assistive technology', async () => {
		const { container, getByRole, rerender } = render(GameCard, {
			name: 'Neon Drift',
			onclick: vi.fn(),
			current: true
		});
		expect(getByRole('button', { name: 'Neon Drift' }).getAttribute('aria-current')).toBe('true');
		expect(container.querySelector('[data-current]')).not.toBeNull();
		await rerender({ current: false });
		expect(getByRole('button', { name: 'Neon Drift' }).getAttribute('aria-current')).toBeNull();
		expect(container.querySelector('[data-current]')).toBeNull();

		const plain = render(GameCard, { name: 'Rooftop trials', current: true });
		expect(plain.getByText('Rooftop trials').getAttribute('aria-current')).toBe('true');
	});

	it('lifts on hover, and is marked interactive, when it leads somewhere', () => {
		for (const target of [{ href: '/games/neon' }, { onclick: vi.fn() }]) {
			const { container, unmount } = render(GameCard, { name: 'Neon Drift', ...target });
			expect(container.innerHTML).toContain('hover:-translate-y-0.5');
			expect(container.querySelector('[data-interactive]')).not.toBeNull();
			unmount();
		}
	});
});
