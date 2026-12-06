/**
 * Tests of `AvatarStack` and of the avatar tones: the people shown (at least one), the overflow
 * chip, the names given to assistive technology, and the stable tone of a person, from their id.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import AvatarStack from './AvatarStack.svelte';
import { toneOf } from '../avatar/tone';

const people = ['Sam', 'Kofi', 'Rayan', 'Lena', 'Ada'].map((name) => ({
	id: name.toLowerCase(),
	name,
	initials: name.slice(0, 2).toUpperCase()
}));

describe('AvatarStack', () => {
	it('shows up to max people, names them, and sums up the rest', () => {
		const { getByRole, getAllByRole, getByText } = render(AvatarStack, {
			people,
			max: 3,
			label: 'Editing now',
			overflowText: (n: number) => `+${n}`
		});
		expect(getByRole('group', { name: 'Editing now' })).toBeTruthy();
		expect(getAllByRole('img').map((img) => img.getAttribute('aria-label'))).toEqual([
			'Sam',
			'Kofi',
			'Rayan'
		]);
		expect(getByText('+2')).toBeTruthy();
	});

	it('shows one person at least, whatever max', () => {
		for (const max of [0, -2]) {
			const { getAllByRole, getByText, unmount } = render(AvatarStack, {
				people,
				max,
				label: 'Editing now',
				overflowText: (n: number) => `+${n}`
			});
			expect(getAllByRole('img').map((img) => img.getAttribute('aria-label'))).toEqual(['Sam']);
			expect(getByText('+4')).toBeTruthy();
			unmount();
		}
	});

	it('colours each person from their id, and names them in no title', () => {
		const { container } = render(AvatarStack, {
			people,
			max: 5,
			label: 'Editing now',
			overflowText: (n: number) => `+${n}`
		});
		const tones = [...container.querySelectorAll('[data-slot="avatar-fallback"]')].map((fallback) =>
			[...fallback.classList].find((name) => name.startsWith('bg-avatar-'))
		);
		// FNV-1a of each id, modulo 5, plus 1: sam 0xdd1c9ddc, kofi 0xb9398696, rayan 0x982f323c,
		// lena 0x17376c97, ada 0x38390dbb.
		expect(tones).toEqual([
			'bg-avatar-2',
			'bg-avatar-2',
			'bg-avatar-5',
			'bg-avatar-3',
			'bg-avatar-4'
		]);
		expect(container.querySelector('[title]')).toBeNull();
	});

	it('has no overflow chip when everyone fits', () => {
		const { queryByText } = render(AvatarStack, {
			people: people.slice(0, 2),
			label: 'Editing now',
			overflowText: (n: number) => `+${n}`
		});
		expect(queryByText(/^\+/)).toBeNull();
	});
});

describe('toneOf', () => {
	it('picks the tone from the FNV-1a hash of the id', () => {
		// FNV-1a's offset basis 0x811c9dc5 for '' (2166136261 % 5 = 1), its published 0xe40c292c
		// (3826002220 % 5 = 0) for 'a', and 0xdd1c9ddc (3709640156 % 5 = 1) for 'sam'.
		expect(toneOf('')).toBe(2);
		expect(toneOf('a')).toBe(1);
		expect(toneOf('sam')).toBe(2);
	});

	it('tells apart ids whose initials are the same', () => {
		// 'sam-ito' and 'sara-ibsen', both "SI": 1 and 5.
		expect([toneOf('sam-ito'), toneOf('sara-ibsen')]).toEqual([1, 5]);
	});
});
